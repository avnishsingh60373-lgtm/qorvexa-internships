const ALLOWED_METHODS = new Set(['GET', 'HEAD', 'OPTIONS', 'POST', 'PUT', 'PATCH', 'DELETE']);
const MAX_URL_LENGTH = 2048;

const SUSPICIOUS_URL_PATTERNS = [
  { rule: 'null_byte', re: /(%00|\\0|\u0000)/i },
  { rule: 'path_traversal', re: /(\.\.\/|\.\.\\|%2e%2e%2f|%2e%2e%5c|%2e%2e\/)/i },
  { rule: 'script_in_url', re: /(<\s*script|%3c\s*script|javascript:|onerror\s*=|onload\s*=)/i },
  { rule: 'jndi_probe', re: /(\$\{jndi:|%24%7bjndi:)/i },
  { rule: 'sensitive_os_path', re: /(\/etc\/passwd|\/proc\/self\/environ|win\.ini)/i },
];

const BLOCKED_DOT_PATHS = /^\/(\.env|\.git|\.htaccess|\.htpasswd|wp-admin|wp-login\.php|phpmyadmin)(\/|$)/i;

function wafGuard(req, res, next) {
  if (!ALLOWED_METHODS.has(req.method)) {
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const rawUrl = String(req.originalUrl || req.url || '');
  if (rawUrl.length > MAX_URL_LENGTH) {
    return res.status(414).json({ error: 'Request URL too long.' });
  }

  const pathOnly = rawUrl.split('?')[0];
  if (BLOCKED_DOT_PATHS.test(pathOnly)) {
    return res.status(404).json({ error: 'Not found.' });
  }

  for (const { rule, re } of SUSPICIOUS_URL_PATTERNS) {
    if (re.test(rawUrl)) {
      console.warn(
        JSON.stringify({
          ts: new Date().toISOString(),
          level: 'warn',
          event: 'WAF_BLOCK',
          rule,
          requestId: req.requestId || '',
          method: req.method,
          path: pathOnly.slice(0, 120),
        })
      );
      return res.status(403).json({ error: 'Request blocked by security filter.' });
    }
  }

  return next();
}

module.exports = wafGuard;
