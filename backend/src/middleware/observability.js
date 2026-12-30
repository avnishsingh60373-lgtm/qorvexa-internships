const crypto = require('crypto');
const env = require('../config/env');

const MAX_SAMPLES = 500;
const durations = [];
let totalRequests = 0;
let totalErrors = 0;
const startedAt = Date.now();

function recordDuration(ms, statusCode) {
  totalRequests += 1;
  if (statusCode >= 500) totalErrors += 1;
  if (durations.length >= MAX_SAMPLES) durations.shift();
  durations.push(ms);
}

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Number(sorted[idx].toFixed(2));
}

function getLatencyMetrics() {
  const sorted = [...durations].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  return {
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    totalRequests,
    totalErrors,
    sampleSize: sorted.length,
    avgMs: sorted.length ? Number((sum / sorted.length).toFixed(2)) : 0,
    p50Ms: percentile(sorted, 50),
    p95Ms: percentile(sorted, 95),
    p99Ms: percentile(sorted, 99),
  };
}

function observabilityMiddleware(req, res, next) {
  const rawId = String(req.headers['x-request-id'] || '').trim();
  const requestId = /^[a-zA-Z0-9_-]{8,64}$/.test(rawId) ? rawId : crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    recordDuration(durationMs, res.statusCode);

    // Structured JSON log (no query strings, cookies, tokens, or PII bodies)
    if (req.path !== '/api/health' && (env.nodeEnv === 'production' || res.statusCode >= 400 || durationMs > 1000)) {
      console.log(
        JSON.stringify({
          ts: new Date().toISOString(),
          level: res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info',
          requestId,
          method: req.method,
          path: req.originalUrl.split('?')[0],
          status: res.statusCode,
          durationMs: Number(durationMs.toFixed(2)),
        })
      );
    }
  });
  next();
}

module.exports = { observabilityMiddleware, getLatencyMetrics };
