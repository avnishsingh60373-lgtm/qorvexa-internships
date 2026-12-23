const express = require('express');
const { z } = require('zod');
const Internship = require('../models/Internship');
const Certificate = require('../models/Certificate');
const Settings = require('../models/Settings');
const ContactMessage = require('../models/ContactMessage');
const User = require('../models/User');
const Enrollment = require('../models/Enrollment');
const BlogPost = require('../models/BlogPost');
const { sanitizePublicSettings } = require('../utils/sanitize');
const { contactLimiter } = require('../middleware/rateLimit');
const { validateBody } = require('../middleware/validate');
const { sendEmail } = require('../services/email');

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
      const q = String(search).trim();
      filter.$or = [
        { title: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { category: { $regex: q, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 60));

    const [items, total] = await Promise.all([
      Internship.find(filter)
        .sort({ category: 1, title: 1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Internship.countDocuments(filter),
    ]);

    return res.json({
      internships: items,
      categories: Internship.CATEGORIES,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/internships/:slug', async (req, res, next) => {
  try {
    const slug = String(req.params.slug || '').toLowerCase().trim();
    const internship = await Internship.findOne({ slug, isActive: true }).lean();
    if (internship) {
      return res.json({ internship });
    }
    const redirected = await Internship.findOne({ previousSlugs: slug, isActive: true })
      .select('slug')
      .lean();
    if (redirected) {
      return res.json({ redirectToSlug: redirected.slug });
    }
    return res.status(404).json({ error: 'Internship not found.' });
  } catch (err) {
    return next(err);
  }
});

router.get('/blogs', async (_req, res, next) => {
  try {
    const posts = await BlogPost.find({ isPublished: true })
      .sort({ publishedAt: -1 })
      .lean();
    return res.json({ posts });
  } catch (err) {
    return next(err);
  }
});

router.get('/blogs/:slug', async (req, res, next) => {
  try {
    const slug = String(req.params.slug || '').toLowerCase().trim();
    const post = await BlogPost.findOne({ slug, isPublished: true }).lean();
    if (!post) {
      return res.status(404).json({ error: 'Blog post not found.' });
    }
    return res.json({ post });
  } catch (err) {
    return next(err);
  }
});

router.get('/settings', async (_req, res, next) => {
  try {
    const s = await Settings.getGlobal();
    return res.json(sanitizePublicSettings(s));
  } catch (err) {
    return next(err);
  }
});

router.get('/verify/:certificateNumber', async (req, res, next) => {
  try {
    const certNumber = String(req.params.certificateNumber || '').trim().toUpperCase();
    if (!certNumber) {
      return res.status(400).json({ error: 'Certificate number is required.' });
    }

    const cert = await Certificate.findOneAndUpdate(
      { certificateNumber: certNumber },
      { $inc: { verificationCount: 1 }, $set: { lastVerifiedAt: new Date() } },
      { new: true }
    ).lean();
    if (!cert) {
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
});

router.post('/contact', contactLimiter, validateBody(contactSchema), async (req, res, next) => {
  try {
    const { name, email, subject, message } = req.validatedBody;
    const settings = await Settings.getGlobal();

    const emailRes = await sendEmail({
      to: settings.contactEmail,
      subject: `[Qorvexa Contact] ${subject}`,
      html: `
        <p><strong>From:</strong> ${name} (${email})</p>
        <p><strong>Subject:</strong> ${subject}</p>
        <p><strong>Message:</strong></p>
        <p>${message}</p>
      `,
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

router.get('/portfolio/:code', async (req, res, next) => {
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
        githubUrls: [e.phase1?.githubUrl, e.phase2?.githubUrl, e.phase3?.githubUrl].filter(Boolean),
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

module.exports = router;
