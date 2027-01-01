const crypto = require('crypto');
const env = require('../config/env');

const CSRF_COOKIE = 'qorvexa_csrf';
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

const CSRF_SECRET = crypto
  .createHash('sha256')
  .update(`qrx-csrf:${env.jwtAdminSecret}:${env.jwtStudentSecret}`)
  .digest();

const ALLOWED_ORIGINS = new Set(
  String(env.frontendUrl || '')
    .split(',')
    .map((u) => u.trim().replace(/\/+$/, ''))
    .filter(Boolean)
);
if (env.nodeEnv !== 'production') {
  ALLOWED_ORIGINS.add('http://localhost:3000');
  ALLOWED_ORIGINS.add('http://127.0.0.1:3000');
}

function signNonce(nonce) {
  return crypto.createHmac('sha256', CSRF_SECRET).update(nonce).digest('hex').slice(0, 32);
}

function generateCsrfToken() {
  const nonce = crypto.randomBytes(16).toString('hex');
  return `${nonce}.${signNonce(nonce)}`;
}

function isValidSignedToken(token) {
  if (typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [nonce, sig] = parts;
  if (!/^[a-f0-9]{32}$/.test(nonce) || !/^[a-f0-9]{32}$/.test(sig)) return false;
  const expected = signNonce(nonce);
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}

function isAllowedOrigin(req) {
  const origin = req.headers.origin;
  if (origin && typeof origin === 'string') {
    return ALLOWED_ORIGINS.has(origin.replace(/\/+$/, ''));
  }
  const referer = req.headers.referer;
  if (referer && typeof referer === 'string') {
    try {
      return ALLOWED_ORIGINS.has(new URL(referer).origin);
    } catch {
      return false;
    }
  }
  return false;
}

function setCsrfCookie(res, token) {
  res.cookie(CSRF_COOKIE, token, {
    httpOnly: false,
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
    secure: env.nodeEnv === 'production',
    partitioned: env.nodeEnv === 'production',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

function csrfTokenHandler(req, res) {
  let token = req.cookies?.[CSRF_COOKIE];
  if (!token || typeof token !== 'string' || !isValidSignedToken(token)) {
    token = generateCsrfToken();
    setCsrfCookie(res, token);
  }
  res.json({ csrfToken: token });
}

function verifyCsrf(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const headerToken = req.headers['x-csrf-token'];
  if (!headerToken || typeof headerToken !== 'string') {
    return res.status(403).json({ error: 'Invalid or missing CSRF token.' });
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE];
  if (cookieToken && typeof cookieToken === 'string') {
    const bufA = Buffer.from(cookieToken);
    const bufB = Buffer.from(headerToken);
    if (bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB)) {
      return next();
    }
    return res.status(403).json({ error: 'CSRF token mismatch.' });
  }

  // Fallback for cross-site browsers that block third-party cookies (CHIPS/Safari/Brave):
  // Require both a valid HMAC-signed CSRF token (fetched via CORS) AND a strictly allowed Origin/Referer.
  if (isValidSignedToken(headerToken) && isAllowedOrigin(req)) {
    return next();
  }

  return res.status(403).json({ error: 'Invalid or missing CSRF token.' });
}

module.exports = { csrfTokenHandler, verifyCsrf, setCsrfCookie, generateCsrfToken };
