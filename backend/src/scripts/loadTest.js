/* eslint-disable no-console */
const { performance } = require('perf_hooks');

function parseArg(name, fallback) {
  const prefix = `--${name}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

const BASE_URL = parseArg('url', 'http://localhost:5000').replace(/\/+$/, '');
const CONCURRENCY = Math.max(1, Math.min(200, Number(parseArg('concurrency', '20')) || 20));
const TOTAL_REQUESTS = Math.max(CONCURRENCY, Math.min(5000, Number(parseArg('requests', '160')) || 160));
const TIMEOUT_MS = Math.max(1000, Number(parseArg('timeout', '10000')) || 10000);

const TARGET_PATHS = [
  '/api/health',
  '/api/public/settings',
  '/api/public/internships?limit=18',
  '/api/public/testimonials',
];

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx];
}

async function run() {
  console.log(
    `Load Test: ${BASE_URL} | concurrency=${CONCURRENCY} | requests=${TOTAL_REQUESTS} | endpoints=${TARGET_PATHS.length}`
  );

  let issued = 0;
  let ok = 0;
  let failed = 0;
  let rateLimited = 0;
  const latencies = [];
  const startedAt = performance.now();

  async function worker() {
    while (true) {
      const i = issued++;
      if (i >= TOTAL_REQUESTS) break;
      const path = TARGET_PATHS[i % TARGET_PATHS.length];
      const t0 = performance.now();
      try {
        const res = await fetch(`${BASE_URL}${path}`, {
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        await res.arrayBuffer();
        const elapsed = performance.now() - t0;
        latencies.push(elapsed);
        if (res.status >= 200 && res.status < 400) {
          ok += 1;
        } else if (res.status === 429) {
          rateLimited += 1;
        } else {
          failed += 1;
        }
      } catch {
        latencies.push(performance.now() - t0);
        failed += 1;
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  const durationSec = (performance.now() - startedAt) / 1000;
  latencies.sort((a, b) => a - b);

  const summary = {
    totalRequests: TOTAL_REQUESTS,
    ok,
    rateLimited,
    failed,
    successRate: `${((ok / TOTAL_REQUESTS) * 100).toFixed(1)}%`,
    durationSec: Number(durationSec.toFixed(2)),
    rps: Number((TOTAL_REQUESTS / Math.max(0.001, durationSec)).toFixed(1)),
    p50Ms: Number(percentile(latencies, 50).toFixed(1)),
    p95Ms: Number(percentile(latencies, 95).toFixed(1)),
    p99Ms: Number(percentile(latencies, 99).toFixed(1)),
    maxMs: Number((latencies[latencies.length - 1] || 0).toFixed(1)),
  };

  console.table(summary);

  const errorRate = failed / TOTAL_REQUESTS;
  if (errorRate > 0.02 || summary.p95Ms > 1500) {
    console.error('LOAD TEST WARN: errorRate > 2% or p95 > 1500ms');
    process.exitCode = 1;
  } else {
    console.log('LOAD TEST PASSED');
  }
}

run().catch((err) => {
  console.error('Load test failed:', err.message);
  process.exit(1);
});
