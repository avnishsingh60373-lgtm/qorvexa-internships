const { BloomFilter } = require('./bloomFilter');
const { BoundedTtlCache } = require('./cache');

const Certificate = require('../models/Certificate');
const Internship = require('../models/Internship');
const BlogPost = require('../models/BlogPost');

// Negative cache (caches 404 misses for 30s to block repeated fake-ID DB lookups)
const negativeCache = new BoundedTtlCache({ maxEntries: 500, defaultTtlMs: 30000 });

// In-flight promise map for Singleflight (request coalescing / stampede protection)
const inFlight = new Map();

// Bloom filters (only short-circuit 404 when `warmed === true` to prevent false negatives)
let certBloom = new BloomFilter({ expectedItems: 50000, falsePositiveRate: 0.005 });
let internshipSlugBloom = new BloomFilter({ expectedItems: 5000, falsePositiveRate: 0.005 });
let blogSlugBloom = new BloomFilter({ expectedItems: 5000, falsePositiveRate: 0.005 });

let warmed = false;
let warmingPromise = null;
let refreshTimer = null;

async function singleflight(key, factory) {
  if (inFlight.has(key)) {
    return inFlight.get(key);
  }
  const promise = Promise.resolve()
    .then(factory)
    .finally(() => {
      inFlight.delete(key);
    });
  inFlight.set(key, promise);
  return promise;
}

async function warmDbGuards() {
  if (warmingPromise) return warmingPromise;

  warmingPromise = (async () => {
    try {
      const [certs, internships, blogs] = await Promise.all([
        Certificate.find({}, { certificateNumber: 1, _id: 0 }).lean(),
        Internship.find({ isActive: true }, { slug: 1, previousSlugs: 1, _id: 0 }).lean(),
        BlogPost.find({ isPublished: true }, { slug: 1, _id: 0 }).lean(),
      ]);

      const nextCert = new BloomFilter({
        expectedItems: Math.max(50000, certs.length * 2),
        falsePositiveRate: 0.005,
      });
      for (const c of certs) {
        if (c.certificateNumber) nextCert.add(String(c.certificateNumber).trim().toUpperCase());
      }

      const nextInternships = new BloomFilter({
        expectedItems: Math.max(5000, internships.length * 3),
        falsePositiveRate: 0.005,
      });
      for (const it of internships) {
        if (it.slug) nextInternships.add(String(it.slug).trim().toLowerCase());
        if (Array.isArray(it.previousSlugs)) {
          for (const prev of it.previousSlugs) {
            if (prev) nextInternships.add(String(prev).trim().toLowerCase());
          }
        }
      }

      const nextBlogs = new BloomFilter({
        expectedItems: Math.max(5000, blogs.length * 2),
        falsePositiveRate: 0.005,
      });
      for (const b of blogs) {
        if (b.slug) nextBlogs.add(String(b.slug).trim().toLowerCase());
      }

      certBloom = nextCert;
      internshipSlugBloom = nextInternships;
      blogSlugBloom = nextBlogs;
      warmed = true;
    } catch (err) {
      // Safe fallback: if warm fails, filters stay non-blocking and queries hit MongoDB normally
      console.warn('[DB Guards] Bloom filter warm skipped:', err.message);
    } finally {
      warmingPromise = null;
    }
  })();

  return warmingPromise;
}

function scheduleGuardRefresh(delayMs = 1500) {
  negativeCache.clear();
  if (refreshTimer) return;
  refreshTimer = setTimeout(() => {
    refreshTimer = null;
    warmDbGuards().catch(() => {});
  }, delayMs);
  refreshTimer.unref?.();
}

function addCertificateToGuard(certificateNumber) {
  const key = String(certificateNumber || '').trim().toUpperCase();
  if (!key) return;
  certBloom.add(key);
  negativeCache.invalidatePrefix(`cert:${key}`);
}

function addInternshipSlugsToGuard(slug, previousSlugs = []) {
  if (slug) {
    const clean = String(slug).trim().toLowerCase();
    internshipSlugBloom.add(clean);
    negativeCache.invalidatePrefix(`internship:${clean}`);
  }
  for (const prev of previousSlugs || []) {
    if (prev) {
      const clean = String(prev).trim().toLowerCase();
      internshipSlugBloom.add(clean);
      negativeCache.invalidatePrefix(`internship:${clean}`);
    }
  }
}

function addBlogSlugToGuard(slug) {
  const clean = String(slug || '').trim().toLowerCase();
  if (!clean) return;
  blogSlugBloom.add(clean);
  negativeCache.invalidatePrefix(`blog:${clean}`);
}

function mightHaveCertificate(certificateNumber) {
  if (!warmed) return true;
  return certBloom.has(String(certificateNumber || '').trim().toUpperCase());
}

function mightHaveInternshipSlug(slug) {
  if (!warmed) return true;
  return internshipSlugBloom.has(String(slug || '').trim().toLowerCase());
}

function mightHaveBlogSlug(slug) {
  if (!warmed) return true;
  return blogSlugBloom.has(String(slug || '').trim().toLowerCase());
}

function getDbGuardStats() {
  return {
    warmed,
    inFlightRequests: inFlight.size,
    bloomFilters: {
      certificates: certBloom.stats(),
      internships: internshipSlugBloom.stats(),
      blogs: blogSlugBloom.stats(),
    },
  };
}

module.exports = {
  negativeCache,
  singleflight,
  warmDbGuards,
  scheduleGuardRefresh,
  addCertificateToGuard,
  addInternshipSlugsToGuard,
  addBlogSlugToGuard,
  mightHaveCertificate,
  mightHaveInternshipSlug,
  mightHaveBlogSlug,
  getDbGuardStats,
};
