const express = require('express');
const { z } = require('zod');
const Internship = require('../models/Internship');
const Certificate = require('../models/Certificate');
const Settings = require('../models/Settings');
const ContactMessage = require('../models/ContactMessage');
const User = require('../models/User');
const Enrollment = require('../models/Enrollment');
const BlogPost = require('../models/BlogPost');
const Testimonial = require('../models/Testimonial');
const { sanitizePublicSettings } = require('../utils/sanitize');
const { INDIAN_UNIVERSITIES } = require('../data/indianUniversities');
const {
  contactLimiter,
  publicVerifyLimiter,
  universitySearchLimiter,
} = require('../middleware/rateLimit');
const { validateBody } = require('../middleware/validate');
const { sendEmail, escapeHtml, renderEmailTemplate } = require('../services/email');
const { publicCache } = require('../utils/cache');
const {
  negativeCache,
  singleflight,
  mightHaveCertificate,
  mightHaveInternshipSlug,
  mightHaveBlogSlug,
} = require('../utils/dbGuards');

const router = express.Router();

router.get('/internships', async (req, res, next) => {
  try {
    const { search = '', category = '', level = '', page = '1', limit = '60' } = req.query;
    const filter = { isActive: true };

    if (category && category !== 'All') {
      filter.category = String(category);
    }

    if (level && level !== 'All') {
      filter.level = String(level);
    }

    if (search && String(search).trim()) {
      const q = String(search).trim().slice(0, 120).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { title: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { category: { $regex: q, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(500, Math.max(1, Number(limit) || 250));
    const trimmedSearch = String(search || '').trim();
    const canCache = !trimmedSearch;
    const cacheKey = `internships:${category || 'All'}:${level || 'All'}:${pageNum}:${limitNum}`;

    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    if (canCache) {
      const cached = publicCache.get(cacheKey);
      if (cached) return res.json(cached);
    }

    const payload = await singleflight(`sf:${cacheKey}`, async () => {
      const [items, total] = await Promise.all([
        Internship.find(filter)
          .sort({ category: 1, title: 1 })
          .skip((pageNum - 1) * limitNum)
          .limit(limitNum)
          .lean(),
        Internship.countDocuments(filter),
      ]);
      const data = {
        internships: items,
        categories: Internship.CATEGORIES,
        total,
        page: pageNum,
        totalPages: Math.ceil(total / limitNum),
      };
      if (canCache) publicCache.set(cacheKey, data, 60000);
      return data;
    });
    return res.json(payload);
  } catch (err) {
    return next(err);
  }
});

router.get('/internships/:slug', async (req, res, next) => {
  try {
    const slug = String(req.params.slug || '').toLowerCase().trim();
    if (!slug) {
      return res.status(400).json({ error: 'Internship slug is required.' });
    }
    const cacheKey = `internship:${slug}`;
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    const cached = publicCache.get(cacheKey);
    if (cached) return res.json(cached);

    // Bloom filter + negative cache: block nonexistent slugs with ZERO MongoDB hits
    if (!mightHaveInternshipSlug(slug) || negativeCache.get(cacheKey)) {
      return res.status(404).json({ error: 'Internship not found.' });
    }

    const result = await singleflight(`sf:${cacheKey}`, async () => {
      const internship = await Internship.findOne({ slug, isActive: true }).lean();
      if (internship) {
        const data = { internship };
        publicCache.set(cacheKey, data, 60000);
        return { status: 200, data };
      }
      const redirected = await Internship.findOne({ previousSlugs: slug, isActive: true })
        .select('slug')
        .lean();
      if (redirected) {
        return { status: 200, data: { redirectToSlug: redirected.slug } };
      }
      negativeCache.set(cacheKey, true, 30000);
      return { status: 404, data: { error: 'Internship not found.' } };
    });

    return res.status(result.status).json(result.data);
  } catch (err) {
    return next(err);
  }
});

router.get('/blogs', async (_req, res, next) => {
  try {
    const cacheKey = 'blogs:list';
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    const cached = publicCache.get(cacheKey);
    if (cached) return res.json(cached);

    const payload = await singleflight(`sf:${cacheKey}`, async () => {
      const posts = await BlogPost.find({ isPublished: true })
        .sort({ publishedAt: -1 })
        .lean();
      const data = { posts };
      publicCache.set(cacheKey, data, 60000);
      return data;
    });
    return res.json(payload);
  } catch (err) {
    return next(err);
  }
});

router.get('/blogs/:slug', async (req, res, next) => {
  try {
    const slug = String(req.params.slug || '').toLowerCase().trim();
    if (!slug) {
      return res.status(400).json({ error: 'Blog slug is required.' });
    }
    const cacheKey = `blog:${slug}`;
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    const cached = publicCache.get(cacheKey);
    if (cached) return res.json(cached);

    // Bloom filter + negative cache: block nonexistent blog slugs with ZERO MongoDB hits
    if (!mightHaveBlogSlug(slug) || negativeCache.get(cacheKey)) {
      return res.status(404).json({ error: 'Blog post not found.' });
    }

    const result = await singleflight(`sf:${cacheKey}`, async () => {
      const post = await BlogPost.findOne({ slug, isPublished: true }).lean();
      if (!post) {
        negativeCache.set(cacheKey, true, 30000);
        return { status: 404, data: { error: 'Blog post not found.' } };
      }
      const data = { post };
      publicCache.set(cacheKey, data, 60000);
      return { status: 200, data };
    });
    return res.status(result.status).json(result.data);
  } catch (err) {
    return next(err);
  }
});

router.get('/testimonials', async (_req, res, next) => {
  try {
    const cacheKey = 'testimonials:list';
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    const cached = publicCache.get(cacheKey);
    if (cached) return res.json(cached);

    const payload = await singleflight(`sf:${cacheKey}`, async () => {
      const testimonials = await Testimonial.find({ isPublished: true })
        .sort({ displayOrder: 1, createdAt: -1 })
        .limit(12)
        .lean();
      const data = { testimonials };
      publicCache.set(cacheKey, data, 60000);
      return data;
    });
    return res.json(payload);
  } catch (err) {
    return next(err);
  }
});

router.get('/settings', async (_req, res, next) => {
  try {
    const cacheKey = 'settings:public';
    res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
    const cached = publicCache.get(cacheKey);
    if (cached) return res.json(cached);

    const payload = await singleflight(`sf:${cacheKey}`, async () => {
      const [s, totalInternships] = await Promise.all([
        Settings.getGlobal(),
        Internship.countDocuments({ isActive: true }),
      ]);
      const data = {
        ...sanitizePublicSettings(s),
        totalInternships,
        totalCategories: Internship.CATEGORIES.length,
      };
      publicCache.set(cacheKey, data, 30000);
      return data;
    });
    return res.json(payload);
  } catch (err) {
    return next(err);
  }
});

router.get('/universities', universitySearchLimiter, async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 100);
  if (!q) {
    return res.json({ universities: [], total: 0 });
  }
  const qLower = q.toLowerCase();

  const localMatches = INDIAN_UNIVERSITIES.filter((u) => u.toLowerCase().includes(qLower));

  let externalMatches = [];
  if (q.length >= 3) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2500);
      const apiRes = await fetch(
        `http://universities.hipolabs.com/search?country=India&name=${encodeURIComponent(q)}`,
        { signal: controller.signal }
      );
      clearTimeout(timer);
      if (apiRes.ok) {
        const list = await apiRes.json();
        if (Array.isArray(list)) {
          externalMatches = list.map((item) => String(item?.name || '').trim()).filter(Boolean);
        }
      }
    } catch {
      // Fall back gracefully to built-in Indian universities directory
    }
  }

  const seen = new Set();
  const merged = [];
  for (const name of [...localMatches, ...externalMatches]) {
    const key = name.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(name);
    }
    if (merged.length >= 40) break;
  }

  return res.json({ universities: merged, total: merged.length });
});

router.get('/verify/:certificateNumber', publicVerifyLimiter, async (req, res, next) => {
  try {
    const certNumber = String(req.params.certificateNumber || '').trim().toUpperCase();
    if (!certNumber) {
      return res.status(400).json({ error: 'Certificate number is required.' });
    }
    // Reject obvious garbage or Bloom-filter / negative-cache misses with ZERO MongoDB hits
    const negKey = `cert:${certNumber}`;
    if (
      certNumber.length > 40 ||
      !/^[A-Z0-9-]+$/.test(certNumber) ||
      !mightHaveCertificate(certNumber) ||
      negativeCache.get(negKey)
    ) {
      return res.status(404).json({ error: 'Certificate not found. Please check the number.' });
    }

    const cert = await Certificate.findOneAndUpdate(
      { certificateNumber: certNumber },
      { $inc: { verificationCount: 1 }, $set: { lastVerifiedAt: new Date() } },
      { new: true }
    ).lean();
    if (!cert) {
      negativeCache.set(negKey, true, 30000);
      return res.status(404).json({ error: 'Certificate not found. Please check the number.' });
    }

    const settings = await Settings.getGlobal();

    const payload = {
      certificateNumber: cert.certificateNumber,
      title: 'Certificate of Completion',
      studentName: cert.studentName,
      internshipTitle: cert.internshipTitle,
      phasesSnapshot: cert.phasesSnapshot,
      startDate: cert.startDate,
      completionDate: cert.completionDate,
      issueDate: cert.issueDate,
      status: cert.status,
      verificationCount: cert.verificationCount || 1,
      revokedAt: cert.revokedAt,
      revokeReason: cert.status === 'Revoked' ? cert.revokeReason : '',
    };

    // Privacy rule: Paid/Complimentary type is hidden publicly unless admin turns on showComplimentaryPublicly
    if (settings.showComplimentaryPublicly) {
      payload.certificateType = cert.type;
    }

    return res.json({ certificate: payload });
  } catch (err) {
    return next(err);
  }
});

const contactSchema = z.object({
  name: z.string().min(2, 'Name is required').max(100),
  email: z.string().email('Valid email is required'),
  subject: z.string().min(3, 'Subject is required').max(200),
  message: z.string().min(10, 'Message must be at least 10 characters').max(3000),
  website: z.string().max(200).optional(),
});

router.post('/contact', contactLimiter, validateBody(contactSchema), async (req, res, next) => {
  try {
    const { name, email, subject, message, website } = req.validatedBody;
    // Silent honeypot trap for automated spam bots
    if (website && website.trim().length > 0) {
      return res.json({ message: 'Thank you for reaching out! We have received your message.' });
    }
    const settings = await Settings.getGlobal();

    const emailRes = await sendEmail({
      to: settings.contactEmail,
      subject: `[Contact] ${subject}`,
      html: renderEmailTemplate({
        variant: 'admin',
        badge: 'Contact Inbox',
        title: subject,
        metaRows: [
          { label: 'From', value: `${name} (${email})` },
          { label: 'Subject', value: subject },
        ],
        intro: escapeHtml(message).replace(/\n/g, '<br/>'),
        footerText: 'Qorvexa Contact Form Alert',
      }),
    });

    await ContactMessage.create({
      name,
      email,
      subject,
      message,
      emailedAdmin: Boolean(emailRes.sent),
    });

    return res.status(201).json({
      message: 'Thank you for contacting us. Your message has been saved and sent to the admin.',
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/portfolio/:code', publicVerifyLimiter, async (req, res, next) => {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    if (!code) return res.status(400).json({ error: 'Portfolio code is required.' });

    const user = await User.findOne({ referralCode: code, isEmailVerified: true })
      .select('name college referralCode referralCount createdAt')
      .lean();
    if (!user) return res.status(404).json({ error: 'Student portfolio not found.' });

    const [certificates, enrollments] = await Promise.all([
      Certificate.find({ studentId: user._id, status: 'Valid' })
        .select('certificateNumber internshipTitle issueDate verificationCount')
        .sort({ issueDate: -1 })
        .lean(),
      Enrollment.find({ studentId: user._id })
        .populate('internshipId', 'title slug category level')
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const projects = enrollments
      .map((e) => ({
        internshipTitle: e.internshipId?.title || 'Internship',
        category: e.internshipId?.category || '',
        slug: e.internshipId?.slug || '',
        allPhasesPassed: Boolean(e.allPhasesPassed),
        githubUrls: Array.isArray(e.phases)
          ? e.phases.map((p) => p?.githubUrl).filter(Boolean)
          : [],
      }))
      .filter((p) => p.githubUrls.length > 0 || p.allPhasesPassed);

    return res.json({
      student: {
        name: user.name,
        college: user.college,
        referralCode: user.referralCode,
        referralCount: user.referralCount || 0,
        joinedAt: user.createdAt,
      },
      certificates,
      projects,
    });
  } catch (err) {
    return next(err);
  }
});

// Public-safe leaderboard (display name, college, cert count, portfolio code only — no emails/phones/IDs)
router.get('/leaderboard', publicVerifyLimiter, async (_req, res, next) => {
  try {
    const certAgg = await Certificate.aggregate([
      { $match: { status: 'Valid', studentId: { $ne: null } } },
      {
        $group: {
          _id: '$studentId',
          certCount: { $sum: 1 },
          lastIssuedAt: { $max: '$issueDate' },
        },
      },
      { $sort: { certCount: -1, lastIssuedAt: -1 } },
      { $limit: 50 },
    ]);

    const studentIds = certAgg.map((row) => row._id);
    const students = await User.find({ _id: { $in: studentIds }, isEmailVerified: true })
      .select('name college referralCode loginStreak')
      .lean();
    const byId = new Map(students.map((u) => [String(u._id), u]));

    const leaders = certAgg
      .map((row) => {
        const u = byId.get(String(row._id));
        if (!u) return null;
        return {
          name: u.name,
          college: u.college || 'Independent Learner',
          certCount: row.certCount,
          streak: u.loginStreak || 0,
          portfolioCode: u.referralCode || '',
          lastIssuedAt: row.lastIssuedAt,
        };
      })
      .filter(Boolean)
      .slice(0, 25);

    const [totalValidCerts, totalActiveTracks] = await Promise.all([
      Certificate.countDocuments({ status: 'Valid' }),
      Internship.countDocuments({ isActive: true }),
    ]);

    return res.json({ leaders, totalValidCerts, totalActiveTracks });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
