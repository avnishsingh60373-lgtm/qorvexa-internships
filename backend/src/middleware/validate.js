const CircuitBreaker = require('../utils/circuitBreaker');

const githubBreaker = new CircuitBreaker('github-api', { failureThreshold: 4, cooldownMs: 30000 });

function sanitizeText(value) {
  if (typeof value !== 'string') return value;
  return value
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/[<>]/g, '')
    .trim();
}

function sanitizeObject(obj) {
  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeObject(item));
  }
  if (obj && typeof obj === 'object') {
    const cleaned = {};
    for (const [key, val] of Object.entries(obj)) {
      if (key === 'password' || key === 'confirmPassword') {
        cleaned[key] = val;
      } else {
        cleaned[key] = sanitizeObject(val);
      }
    }
    return cleaned;
  }
  if (typeof obj === 'string') {
    return sanitizeText(obj);
  }
  return obj;
}

function validateBody(schema) {
  return (req, res, next) => {
    const sanitized = sanitizeObject(req.body || {});
    const result = schema.safeParse(sanitized);
    if (!result.success) {
      const issues = result.error.issues.map((i) => `${i.path.join('.') || 'field'}: ${i.message}`);
      return res.status(400).json({
        error: issues[0] || 'Validation failed',
        details: issues,
      });
    }
    req.validatedBody = result.data;
    return next();
  };
}

function validateGitHubRepoUrl(rawUrl) {
  try {
    const trimmed = String(rawUrl || '').trim();
    if (!trimmed || /[<>"'\s]/.test(trimmed)) return null;
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.hostname.toLowerCase() !== 'github.com' && parsed.hostname.toLowerCase() !== 'www.github.com') {
      return null;
    }
    const parts = parsed.pathname.split('/').filter(Boolean);
    if (parts.length < 2) return null;
    const owner = parts[0];
    const repo = parts[1].replace(/\.git$/i, '');
    if (!/^[A-Za-z0-9_.-]+$/.test(owner) || !/^[A-Za-z0-9_.-]+$/.test(repo)) return null;
    return {
      url: `https://github.com/${owner}/${repo}`,
      owner,
      repo,
    };
  } catch {
    return null;
  }
}

async function verifyGitHubRepoExists(owner, repo) {
  if (githubBreaker.isOpen()) {
    return { ok: true };
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
      headers: { 'User-Agent': 'Qorvexa-Internships', Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.status === 200) {
      githubBreaker.recordSuccess();
      const data = await res.json();
      if (data.private) {
        return { ok: false, reason: 'GitHub repository is private. Make it public before submitting.' };
      }
      if (data.size === 0) {
        return { ok: false, reason: 'GitHub repository appears to be empty. Push your code before submitting.' };
      }
      return { ok: true };
    }
    if (res.status === 404) {
      githubBreaker.recordSuccess();
      return { ok: false, reason: 'GitHub repository does not exist or is private.' };
    }
    if (res.status >= 500) {
      githubBreaker.recordFailure();
    }
    // If GitHub rate-limits (403/429) or network unavailable, allow valid URL format
    return { ok: true };
  } catch {
    githubBreaker.recordFailure();
    return { ok: true };
  }
}

function extractYouTubeVideoId(rawUrl) {
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.toLowerCase();
    let videoId = null;

    if (host === 'youtu.be') {
      videoId = parsed.pathname.split('/').filter(Boolean)[0] || null;
    } else if (host === 'youtube.com' || host === 'www.youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch') {
        videoId = parsed.searchParams.get('v');
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/')[2];
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/')[2];
      }
    }

    if (!videoId || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
      return null;
    }
    return videoId;
  } catch {
    return null;
  }
}

module.exports = {
  sanitizeText,
  sanitizeObject,
  validateBody,
  validateGitHubRepoUrl,
  verifyGitHubRepoExists,
  extractYouTubeVideoId,
  githubBreaker,
};
