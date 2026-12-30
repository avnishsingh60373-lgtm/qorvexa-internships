/* Self-contained integration test suite for Qorvexa Backend + Frontend */
const BASE_API = process.env.TEST_API_URL || 'http://localhost:5000';
const BASE_WEB = process.env.TEST_WEB_URL || 'http://localhost:3000';

let passed = 0;
let failed = 0;

function check(name, condition, detail = '') {
  if (condition) {
    passed += 1;
    console.log(`PASS  ${name}`);
  } else {
    failed += 1;
    console.error(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

async function run() {
  // 1. Health + UUID X-Request-Id
  const healthRes = await fetch(`${BASE_API}/api/health`);
  const reqId = healthRes.headers.get('x-request-id') || '';
  check('GET /api/health returns 200', healthRes.status === 200, `got ${healthRes.status}`);
  check('X-Request-Id UUID header present', reqId.length >= 8, `got "${reqId}"`);

  // 2. Brotli compression on large JSON payload
  const listRes = await fetch(`${BASE_API}/api/public/internships?limit=250`, {
    headers: { 'Accept-Encoding': 'br, gzip' },
  });
  const encoding = listRes.headers.get('content-encoding') || '';
  const listJson = await listRes.json();
  check('GET /api/public/internships returns 200', listRes.status === 200);
  check('Catalog returns >= 200 active internships', Number(listJson.total) >= 200, `got ${listJson.total}`);
  check('Brotli/Gzip compression active on large JSON', encoding === 'br' || encoding === 'gzip', `got "${encoding}"`);

  // 3. Public settings & discount shape
  const settingsRes = await fetch(`${BASE_API}/api/public/settings`);
  const settings = await settingsRes.json();
  check('GET /api/public/settings returns discount object', Boolean(settings.festivalDiscount));

  // 4. Leaderboard PII safety
  const lbRes = await fetch(`${BASE_API}/api/public/leaderboard`);
  const lbText = await lbRes.text();
  check('Leaderboard has no email/phone/passwordHash', !/email|phone|passwordHash/.test(lbText));

  // 5. CSRF enforcement
  const noCsrf = await fetch(`${BASE_API}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  check('POST without CSRF rejected (403)', noCsrf.status === 403, `got ${noCsrf.status}`);

  // 6. NoSQL injection rejection with valid CSRF
  const csrfRes = await fetch(`${BASE_API}/api/csrf-token`);
  const cookiePair = (csrfRes.headers.get('set-cookie') || '').split(';')[0];
  const { csrfToken } = await csrfRes.json();
  const nosqlRes = await fetch(`${BASE_API}/api/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: BASE_WEB,
      Cookie: cookiePair,
      'X-CSRF-Token': csrfToken,
    },
    body: JSON.stringify({ email: { $ne: null }, password: 'x' }),
  });
  check('NoSQL injection rejected (400)', nosqlRes.status === 400, `got ${nosqlRes.status}`);

  // 7. RBAC / Auth guards (must return 401)
  for (const ep of [
    '/api/auth/me',
    '/api/student/dashboard',
    '/api/admin/me',
    '/api/admin/team',
    '/api/admin/discount',
    '/api/admin/email-logs',
    '/api/admin/metrics',
    '/api/admin/backups',
  ]) {
    const r = await fetch(`${BASE_API}${ep}`);
    check(`Auth guard ${ep} -> 401`, r.status === 401, `got ${r.status}`);
  }

  // 8. Dotfiles & path traversal (must return 404)
  for (const ep of ['/.env', '/.git/HEAD', '/backups/x.json', '/uploads/../src/config/env.js']) {
    const r = await fetch(`${BASE_API}${ep}`);
    check(`Blocked path ${ep} -> 404`, r.status === 404, `got ${r.status}`);
  }

  // 9. Image caching on /uploads
  const sigRes = await fetch(`${BASE_API}/uploads/admin-signature-scanned.png`);
  const cc = sigRes.headers.get('cache-control') || '';
  check('Signature image served (200)', sigRes.status === 200, `got ${sigRes.status}`);
  check('Signature image Cache-Control max-age set', /max-age=\d+/.test(cc), `got "${cc}"`);

  // 10. Frontend security headers & pages
  const webRes = await fetch(`${BASE_WEB}/`);
  const webHtml = await webRes.text();
  check('Frontend / returns 200 without Next error', webRes.status === 200 && !webHtml.includes('__next_error__'));
  check('Frontend sets X-Frame-Options: DENY', webRes.headers.get('x-frame-options') === 'DENY');
  check('Frontend sets X-Content-Type-Options: nosniff', webRes.headers.get('x-content-type-options') === 'nosniff');

  console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error('Integration test crashed:', err.message);
  process.exit(1);
});
