const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const QRCode = require('qrcode');
const { z } = require('zod');
const { parse } = require('csv-parse/sync');
const env = require('../config/env');
const Admin = require('../models/Admin');
const User = require('../models/User');
const Internship = require('../models/Internship');
const Enrollment = require('../models/Enrollment');
const Payment = require('../models/Payment');
const Certificate = require('../models/Certificate');
const Settings = require('../models/Settings');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');
const BlogPost = require('../models/BlogPost');
const ContactMessage = require('../models/ContactMessage');
const { verifyAdmin } = require('../middleware/auth');
const { adminLoginLimiter } = require('../middleware/rateLimit');
const { validateBody, extractYouTubeVideoId } = require('../middleware/validate');
const { uploadImage, uploadCsv, verifyImageMagicBytes } = require('../middleware/upload');
const { issueCertificate } = require('../services/certificate');
const { generateCertificatePdfBuffer } = require('../services/pdf');
const { sendEmail } = require('../services/email');
const { logAudit } = require('../services/audit');
const { runPhase1Reminders } = require('../services/reminders');
const { runDatabaseBackup, listBackups, getBackupFilePath } = require('../utils/backup');

const router = express.Router();

function setAdminCookie(res, adminId, tokenVersion = 0) {
  const token = jwt.sign({ id: adminId, role: 'admin', tokenVersion }, env.jwtAdminSecret, {
    expiresIn: env.adminJwtExpiresIn,
  });
  res.cookie('qorvexa_admin_token', token, {
    httpOnly: true,
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
    secure: env.nodeEnv === 'production',
    path: '/',
    maxAge: 8 * 60 * 60 * 1000,
  });
}

function slugify(str) {
  return String(str)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const adminLoginSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  password: z.string().min(1, 'Password is required'),
});

router.post('/login', adminLoginLimiter, validateBody(adminLoginSchema), async (req, res, next) => {
  try {
    const { userId, password } = req.validatedBody;
    const admin = await Admin.findOne({ userId: userId.trim() });

    if (!admin) {
      return res.status(401).json({ error: 'Invalid admin credentials.' });
    }

    if (admin.isLocked()) {
      const remainingMin = Math.ceil((admin.lockUntil.getTime() - Date.now()) / 60000);
      return res.status(423).json({
        error: `Admin account locked due to 5 failed attempts. Try again in ${remainingMin} minute(s).`,
      });
    }

    const match = await bcrypt.compare(password, admin.passwordHash);
    if (!match) {
      admin.failedLoginAttempts += 1;
      if (admin.failedLoginAttempts >= 5) {
        admin.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
        await admin.save();
        await logAudit({
          actorType: 'system',
          actorId: admin.userId,
          action: 'ADMIN_LOCKED_OUT',
          targetType: 'Admin',
          targetId: admin._id,
          details: { failedAttempts: admin.failedLoginAttempts },
          req,
        });
        return res.status(423).json({
          error: 'Account locked for 15 minutes after 5 consecutive failed login attempts.',
        });
      }
      await admin.save();
      return res.status(401).json({
        error: `Invalid admin credentials. (${5 - admin.failedLoginAttempts} attempt(s) remaining before lockout)`,
      });
    }

    admin.failedLoginAttempts = 0;
    admin.lockUntil = null;
    admin.lastLoginAt = new Date();
    await admin.save();

    setAdminCookie(res, admin._id.toString(), admin.tokenVersion || 0);
    await logAudit({
      actorType: 'admin',
      actorId: admin.userId,
      action: 'ADMIN_LOGIN',
      targetType: 'Admin',
      targetId: admin._id,
      req,
    });

    return res.json({
      message: 'Admin logged in successfully.',
      admin: { userId: admin.userId, name: admin.name },
    });
  } catch (err) {
    return next(err);
  }
});

// Every route below requires the admin JWT
router.use(verifyAdmin);

router.post('/logout', (req, res) => {
  res.clearCookie('qorvexa_admin_token', { path: '/' });
  return res.json({ message: 'Admin logged out.' });
});

router.post('/logout-all', async (req, res, next) => {
  try {
    await Admin.findByIdAndUpdate(req.admin._id, { $inc: { tokenVersion: 1 } });
    await logAudit({
      actorId: req.admin.userId,
      action: 'LOGOUT_ALL_ADMIN_SESSIONS',
      targetType: 'Admin',
      targetId: req.admin._id,
      req,
    });
    res.clearCookie('qorvexa_admin_token', { path: '/' });
    return res.json({ message: 'All admin sessions invalidated.' });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', async (req, res, next) => {
  try {
    const [pendingSubmissions, pendingPayments, pendingMessages] = await Promise.all([
      Enrollment.countDocuments({ 'phases.status': 'Pending Review' }),
      Payment.countDocuments({ status: 'Pending' }),
      ContactMessage.countDocuments({ isResolved: { $ne: true } }),
    ]);
    return res.json({
      admin: req.admin,
      counts: { pendingSubmissions, pendingPayments, pendingMessages },
    });
  } catch (err) {
    return next(err);
  }
});

// --- STUDENTS DIRECTORY ---
router.get('/students', async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const filter = {};
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { college: regex }, { phone: regex }];
    }

    const [users, enrollCounts, certCounts] = await Promise.all([
      User.find(filter)
        .select('name email phone college isEmailVerified referralCode referralCount coins loginStreak freeRewardUnlocked createdAt')
        .sort({ createdAt: -1 })
        .limit(300)
        .lean(),
      Enrollment.aggregate([{ $group: { _id: '$studentId', count: { $sum: 1 } } }]),
      Certificate.aggregate([
        { $match: { status: 'Valid', studentId: { $ne: null } } },
        { $group: { _id: '$studentId', count: { $sum: 1 } } },
      ]),
    ]);

    const enrollMap = new Map(enrollCounts.map((e) => [String(e._id), e.count]));
    const certMap = new Map(certCounts.map((c) => [String(c._id), c.count]));

    const students = users.map((u) => ({
      ...u,
      enrollmentsCount: enrollMap.get(String(u._id)) || 0,
      certificatesCount: certMap.get(String(u._id)) || 0,
    }));

    return res.json({ students });
  } catch (err) {
    return next(err);
  }
});

router.get('/students/export', async (_req, res, next) => {
  try {
    const [users, enrollCounts, certCounts] = await Promise.all([
      User.find()
        .select('name email phone college isEmailVerified createdAt')
        .sort({ createdAt: -1 })
        .lean(),
      Enrollment.aggregate([{ $group: { _id: '$studentId', count: { $sum: 1 } } }]),
      Certificate.aggregate([
        { $match: { status: 'Valid', studentId: { $ne: null } } },
        { $group: { _id: '$studentId', count: { $sum: 1 } } },
      ]),
    ]);
    const enrollMap = new Map(enrollCounts.map((e) => [String(e._id), e.count]));
    const certMap = new Map(certCounts.map((c) => [String(c._id), c.count]));

    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = ['Name', 'Email', 'Phone', 'College', 'Verified', 'Enrollments', 'Certificates', 'Joined'];
    const rows = users.map((u) =>
      [
        esc(u.name),
        esc(u.email),
        esc(u.phone),
        esc(u.college),
        esc(u.isEmailVerified ? 'Yes' : 'No'),
        esc(enrollMap.get(String(u._id)) || 0),
        esc(certMap.get(String(u._id)) || 0),
        esc(new Date(u.createdAt).toISOString().slice(0, 10)),
      ].join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="qorvexa-students.csv"');
    return res.send(csv);
  } catch (err) {
    return next(err);
  }
});

// --- CONTACT MESSAGES INBOX ---
router.get('/messages', async (req, res, next) => {
  try {
    const status = String(req.query.status || 'all');
    const filter = {};
    if (status === 'open') filter.isResolved = { $ne: true };
    if (status === 'resolved') filter.isResolved = true;
    const messages = await ContactMessage.find(filter).sort({ createdAt: -1 }).limit(200).lean();
    return res.json({ messages });
  } catch (err) {
    return next(err);
  }
});

router.patch('/messages/:id/resolve', async (req, res, next) => {
  try {
    const msg = await ContactMessage.findById(req.params.id);
    if (!msg) return res.status(404).json({ error: 'Message not found.' });
    msg.isResolved = !msg.isResolved;
    msg.resolvedAt = msg.isResolved ? new Date() : null;
    await msg.save();

    await logAudit({
      actorId: req.admin.userId,
      action: msg.isResolved ? 'RESOLVE_CONTACT_MESSAGE' : 'REOPEN_CONTACT_MESSAGE',
      targetType: 'ContactMessage',
      targetId: msg._id.toString(),
      details: { email: msg.email, subject: msg.subject },
      req,
    });

    return res.json({ message: msg.isResolved ? 'Marked as resolved.' : 'Reopened.', contactMessage: msg });
  } catch (err) {
    return next(err);
  }
});

router.post('/reminders/run', async (req, res, next) => {
  try {
    const result = await runPhase1Reminders();
    await logAudit({
      actorId: req.admin.userId,
      action: 'RUN_PHASE1_REMINDERS',
      targetType: 'System',
      targetId: 'reminders',
      details: result,
      req,
    });
    return res.json({ message: `Checked ${result.checked} enrollment(s), sent ${result.sent} reminder(s).`, ...result });
  } catch (err) {
    return next(err);
  }
});

router.get('/dashboard', async (_req, res, next) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setHours(0, 0, 0, 0);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

    const [
      registeredTotal,
      students,
      enrollments,
      phase1Passed,
      phase2Passed,
      completions,
      pendingPayments,
      paidCount,
      certifiedCount,
      freeCertificates,
      revenueAgg,
      dailyEnrollAgg,
      dailyRevAgg,
      settingsDoc,
      rejectedPayments24h,
      lockoutEvents,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isEmailVerified: true }),
      Enrollment.countDocuments(),
      Enrollment.countDocuments({ 'phase1.status': 'passed' }),
      Enrollment.countDocuments({ 'phase2.status': 'passed' }),
      Enrollment.countDocuments({ allPhasesPassed: true }),
      Payment.countDocuments({ status: 'Pending' }),
      Payment.countDocuments({ status: { $in: ['Verified', 'Certificate Issued'] } }),
      Certificate.countDocuments({ status: 'Valid' }),
      Certificate.countDocuments({ type: 'Complimentary' }),
      Payment.aggregate([
        { $match: { status: { $in: ['Verified', 'Certificate Issued'] } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Enrollment.aggregate([
        { $match: { createdAt: { $gte: sevenDaysAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
      ]),
      Payment.aggregate([
        {
          $match: {
            status: { $in: ['Verified', 'Certificate Issued'] },
            createdAt: { $gte: sevenDaysAgo },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            amount: { $sum: '$amount' },
          },
        },
      ]),
      Settings.getGlobal(),
      Payment.countDocuments({
        status: 'Rejected',
        createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      }),
      AuditLog.find({
        action: { $in: ['ADMIN_LOCKED_OUT', 'REVOKE_CERTIFICATE', 'REJECT_PAYMENT'] },
      })
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    const enrollByDay = new Map(dailyEnrollAgg.map((d) => [d._id, d.count]));
    const revByDay = new Map(dailyRevAgg.map((d) => [d._id, d.amount]));
    const dailyTrend = [];
    for (let i = 0; i < 7; i += 1) {
      const dt = new Date(sevenDaysAgo);
      dt.setDate(sevenDaysAgo.getDate() + i);
      const key = dt.toISOString().slice(0, 10);
      dailyTrend.push({
        date: key,
        label: dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        enrollments: enrollByDay.get(key) || 0,
        revenue: revByDay.get(key) || 0,
      });
    }

    return res.json({
      stats: {
        students,
        enrollments,
        completions,
        pendingPayments,
        freeCertificates,
        totalRevenue: revenueAgg[0]?.total || 0,
      },
      funnel: [
        { label: 'Registered', count: registeredTotal },
        { label: 'OTP Verified', count: students },
        { label: 'Enrolled', count: enrollments },
        { label: 'Phase 1 Passed', count: phase1Passed },
        { label: 'Phase 2 Passed', count: phase2Passed },
        { label: 'All 3 Phases', count: completions },
        { label: 'Paid', count: paidCount },
        { label: 'Certified', count: certifiedCount },
      ],
      dailyTrend,
      alerts: {
        pendingPayments,
        rejectedPayments24h,
        recentSecurityEvents: lockoutEvents,
      },
      health: {
        mongoConnected: User.db.readyState === 1,
        smtpConfigured: Boolean(env.smtp?.host && env.smtp?.user),
        razorpayConfigured: Boolean(env.razorpay?.keyId && env.razorpay?.keySecret),
        autoInspect: settingsDoc?.autoInspect !== false,
        lastBackupAt: listBackups()[0]?.updatedAt || null,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// --- INTERNSHIPS CRUD & CSV IMPORT ---
router.get('/internships', async (_req, res, next) => {
  try {
    const internships = await Internship.find().sort({ category: 1, title: 1 }).lean();
    return res.json({ internships, categories: Internship.CATEGORIES });
  } catch (err) {
    return next(err);
  }
});

const internshipSchema = z.object({
  title: z.string().min(3).max(150),
  slug: z.string().optional().default(''),
  category: z.enum(Internship.CATEGORIES),
  description: z.string().min(10),
  duration: z.string().min(2).max(50).default('4 Weeks'),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Beginner'),
  feeInr: z.union([z.coerce.number().min(0).max(100000), z.null()]).optional().default(null),
  isActive: z.boolean().default(true),
  phases: z
    .array(
      z.object({
        phaseNumber: z.number().int().min(1).max(3),
        title: z.string().min(3),
        question: z.string().optional().default(''),
        taskDescription: z.string().min(10),
        deliverables: z.string().min(3),
        youtubeUrlHindi: z.string().optional().default(''),
        youtubeUrlEnglish: z.string().optional().default(''),
      })
    )
    .length(3, 'Exactly 3 phases are required'),
});

router.post('/internships', validateBody(internshipSchema), async (req, res, next) => {
  try {
    const data = req.validatedBody;
    for (const p of data.phases) {
      if (p.youtubeUrlHindi && !extractYouTubeVideoId(p.youtubeUrlHindi)) {
        return res.status(400).json({ error: `Phase ${p.phaseNumber} Hindi YouTube URL is invalid.` });
      }
      if (p.youtubeUrlEnglish && !extractYouTubeVideoId(p.youtubeUrlEnglish)) {
        return res.status(400).json({ error: `Phase ${p.phaseNumber} English YouTube URL is invalid.` });
      }
    }
    const baseSlug = slugify(data.slug || data.title);
    let slug = baseSlug;
    let suffix = 1;
    while (await Internship.findOne({ slug })) {
      slug = `${baseSlug}-${suffix++}`;
    }

    const internship = await Internship.create({ ...data, slug });
    await logAudit({
      actorId: req.admin.userId,
      action: 'CREATE_INTERNSHIP',
      targetType: 'Internship',
      targetId: internship._id,
      details: { title: internship.title, category: internship.category, slug: internship.slug },
      req,
    });
    return res.status(201).json({ message: 'Internship created.', internship });
  } catch (err) {
    return next(err);
  }
});

router.put('/internships/:id', validateBody(internshipSchema), async (req, res, next) => {
  try {
    const existing = await Internship.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Internship not found.' });

    const data = req.validatedBody;
    for (const p of data.phases) {
      if (p.youtubeUrlHindi && !extractYouTubeVideoId(p.youtubeUrlHindi)) {
        return res.status(400).json({ error: `Phase ${p.phaseNumber} Hindi YouTube URL is invalid.` });
      }
      if (p.youtubeUrlEnglish && !extractYouTubeVideoId(p.youtubeUrlEnglish)) {
        return res.status(400).json({ error: `Phase ${p.phaseNumber} English YouTube URL is invalid.` });
      }
    }
    const requestedSlug = data.slug ? slugify(data.slug) : existing.slug;
    if (requestedSlug && requestedSlug !== existing.slug) {
      const conflict = await Internship.findOne({ slug: requestedSlug, _id: { $ne: existing._id } });
      if (conflict) {
        return res.status(409).json({ error: `Slug "${requestedSlug}" is already in use.` });
      }
      if (!existing.previousSlugs.includes(existing.slug)) {
        existing.previousSlugs.push(existing.slug);
      }
      existing.previousSlugs = existing.previousSlugs.filter((s) => s !== requestedSlug);
      existing.slug = requestedSlug;
    }

    existing.title = data.title;
    existing.category = data.category;
    existing.description = data.description;
    existing.duration = data.duration;
    existing.level = data.level;
    existing.feeInr = data.feeInr ?? null;
    existing.isActive = data.isActive;
    existing.phases = data.phases;
    await existing.save();

    await logAudit({
      actorId: req.admin.userId,
      action: 'UPDATE_INTERNSHIP',
      targetType: 'Internship',
      targetId: existing._id,
      details: { title: existing.title, slug: existing.slug },
      req,
    });
    return res.json({ message: 'Internship updated.', internship: existing });
  } catch (err) {
    return next(err);
  }
});

router.patch('/internships/:id/toggle', async (req, res, next) => {
  try {
    const internship = await Internship.findById(req.params.id);
    if (!internship) return res.status(404).json({ error: 'Internship not found.' });
    internship.isActive = !internship.isActive;
    await internship.save();

    await logAudit({
      actorId: req.admin.userId,
      action: 'TOGGLE_INTERNSHIP',
      targetType: 'Internship',
      targetId: internship._id,
      details: { isActive: internship.isActive },
      req,
    });
    return res.json({ message: `Internship ${internship.isActive ? 'enabled' : 'disabled'}.`, internship });
  } catch (err) {
    return next(err);
  }
});

router.delete('/internships/:id', async (req, res, next) => {
  try {
    const internship = await Internship.findByIdAndDelete(req.params.id);
    if (!internship) return res.status(404).json({ error: 'Internship not found.' });
    await logAudit({
      actorId: req.admin.userId,
      action: 'DELETE_INTERNSHIP',
      targetType: 'Internship',
      targetId: internship._id,
      details: { title: internship.title },
      req,
    });
    return res.json({ message: 'Internship deleted.' });
  } catch (err) {
    return next(err);
  }
});

router.get('/internships/export-csv', async (_req, res, next) => {
  try {
    const items = await Internship.find().sort({ category: 1, title: 1 }).lean();
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = [
      'slug', 'title', 'category', 'duration', 'level', 'isActive', 'description',
      'phase1Title', 'phase1Question', 'phase1Task', 'phase1YoutubeHindi', 'phase1YoutubeEnglish',
      'phase2Title', 'phase2Question', 'phase2Task', 'phase2YoutubeHindi', 'phase2YoutubeEnglish',
      'phase3Title', 'phase3Question', 'phase3Task', 'phase3YoutubeHindi', 'phase3YoutubeEnglish',
    ];
    const rows = items.map((item) => {
      const p1 = item.phases?.find((p) => p.phaseNumber === 1) || {};
      const p2 = item.phases?.find((p) => p.phaseNumber === 2) || {};
      const p3 = item.phases?.find((p) => p.phaseNumber === 3) || {};
      return [
        esc(item.slug), esc(item.title), esc(item.category), esc(item.duration), esc(item.level),
        esc(item.isActive !== false), esc(item.description),
        esc(p1.title), esc(p1.question), esc(p1.taskDescription), esc(p1.youtubeUrlHindi), esc(p1.youtubeUrlEnglish),
        esc(p2.title), esc(p2.question), esc(p2.taskDescription), esc(p2.youtubeUrlHindi), esc(p2.youtubeUrlEnglish),
        esc(p3.title), esc(p3.question), esc(p3.taskDescription), esc(p3.youtubeUrlHindi), esc(p3.youtubeUrlEnglish),
      ].join(',');
    });
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="qorvexa-internships.csv"');
    return res.send([header.join(','), ...rows].join('\n'));
  } catch (err) {
    return next(err);
  }
});

router.post('/internships/import-csv', uploadCsv.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'CSV file is required.' });
    }
    const records = parse(req.file.buffer.toString('utf8'), {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    if (!records.length) {
      return res.status(400).json({ error: 'CSV file has no rows.' });
    }

    let createdCount = 0;
    let updatedCount = 0;
    const errors = [];

    for (let i = 0; i < records.length; i += 1) {
      const row = records[i];
      try {
        const existing = row.slug ? await Internship.findOne({ slug: row.slug.trim() }) : null;
        if (existing) {
          if (row.title) existing.title = row.title;
          if (row.category && Internship.CATEGORIES.includes(row.category)) existing.category = row.category;
          if (row.description) existing.description = row.description;
          if (row.duration) existing.duration = row.duration;
          if (['Beginner', 'Intermediate', 'Advanced'].includes(row.level)) existing.level = row.level;
          if (row.isActive !== undefined && row.isActive !== '') existing.isActive = row.isActive !== 'false';
          [1, 2, 3].forEach((num) => {
            const p = existing.phases.find((ph) => ph.phaseNumber === num);
            if (!p) return;
            if (row[`phase${num}Title`]) p.title = row[`phase${num}Title`];
            if (row[`phase${num}Question`] !== undefined) p.question = row[`phase${num}Question`];
            if (row[`phase${num}Task`]) p.taskDescription = row[`phase${num}Task`];
            if (row[`phase${num}YoutubeHindi`] !== undefined) p.youtubeUrlHindi = row[`phase${num}YoutubeHindi`];
            if (row[`phase${num}YoutubeEnglish`] !== undefined) p.youtubeUrlEnglish = row[`phase${num}YoutubeEnglish`];
          });
          await existing.save();
          updatedCount += 1;
          continue;
        }

        if (!Internship.CATEGORIES.includes(row.category)) {
          throw new Error(`Invalid category "${row.category}"`);
        }
        const baseSlug = slugify(row.title);
        let slug = baseSlug;
        let idx = 1;
        while (await Internship.findOne({ slug })) {
          slug = `${baseSlug}-${idx++}`;
        }
        await Internship.create({
          title: row.title,
          slug,
          category: row.category,
          description: row.description || `${row.title} project-based virtual internship.`,
          duration: row.duration || '4 Weeks',
          level: ['Beginner', 'Intermediate', 'Advanced'].includes(row.level) ? row.level : 'Beginner',
          isActive: row.isActive !== 'false',
          phases: [
            {
              phaseNumber: 1,
              title: row.phase1Title,
              question: row.phase1Question || '',
              taskDescription: row.phase1Task,
              deliverables: row.phase1Deliverables || 'GitHub Repository & YouTube Demo',
              youtubeUrlHindi: row.phase1YoutubeHindi || '',
              youtubeUrlEnglish: row.phase1YoutubeEnglish || '',
            },
            {
              phaseNumber: 2,
              title: row.phase2Title,
              question: row.phase2Question || '',
              taskDescription: row.phase2Task,
              deliverables: row.phase2Deliverables || 'GitHub Repository & YouTube Demo',
              youtubeUrlHindi: row.phase2YoutubeHindi || '',
              youtubeUrlEnglish: row.phase2YoutubeEnglish || '',
            },
            {
              phaseNumber: 3,
              title: row.phase3Title,
              question: row.phase3Question || '',
              taskDescription: row.phase3Task,
              deliverables: row.phase3Deliverables || 'GitHub Repository & YouTube Demo',
              youtubeUrlHindi: row.phase3YoutubeHindi || '',
              youtubeUrlEnglish: row.phase3YoutubeEnglish || '',
            },
          ],
        });
        createdCount += 1;
      } catch (err) {
        errors.push(`Row ${i + 2}: ${err.message}`);
      }
    }

    await logAudit({
      actorId: req.admin.userId,
      action: 'CSV_IMPORT_INTERNSHIPS',
      targetType: 'Internship',
      details: { createdCount, updatedCount, errorCount: errors.length },
      req,
    });

    return res.json({
      message: `Created ${createdCount}, updated ${updatedCount} internship(s).`,
      createdCount,
      updatedCount,
      errors,
    });
  } catch (err) {
    return next(err);
  }
});

// --- SUBMISSIONS REVIEW (ALL ENROLLMENTS & ALL 3 PHASES) ---
router.get('/submissions', async (_req, res, next) => {
  try {
    const enrollments = await Enrollment.find()
      .populate('studentId', 'name email phone college')
      .populate('internshipId', 'title category')
      .sort({ updatedAt: -1 })
      .limit(300)
      .lean();

    return res.json({ enrollments });
  } catch (err) {
    return next(err);
  }
});

const reviewSchema = z.object({
  action: z.enum(['unlock', 'approve', 'reject']),
  comment: z.string().max(500).optional().default(''),
});

router.post(
  '/submissions/:enrollmentId/phases/:phaseNumber/review',
  validateBody(reviewSchema),
  async (req, res, next) => {
    try {
      const phaseNumber = Number(req.params.phaseNumber);
      if (![1, 2, 3].includes(phaseNumber)) {
        return res.status(400).json({ error: 'Invalid phase number.' });
      }
      const { action, comment } = req.validatedBody;
      if (action === 'reject' && !comment.trim()) {
        return res.status(400).json({ error: 'A rejection comment is required.' });
      }

      const enrollment = await Enrollment.findById(req.params.enrollmentId)
        .populate('studentId', 'name email')
        .populate('internshipId', 'title');
      if (!enrollment) return res.status(404).json({ error: 'Enrollment not found.' });

      const phase = enrollment.phases.find((p) => p.phaseNumber === phaseNumber);
      if (!phase) return res.status(404).json({ error: 'Phase not found.' });

      if (action === 'unlock') {
        phase.status = 'Unlocked';
        phase.adminComment = comment || '';
      } else if (action === 'approve') {
        phase.status = 'Passed';
        phase.adminComment = comment || 'Approved';
        phase.reviewedAt = new Date();

        if (phaseNumber < 3) {
          const nextPhase = enrollment.phases.find((p) => p.phaseNumber === phaseNumber + 1);
          if (nextPhase && nextPhase.status === 'Locked') {
            nextPhase.status = 'Unlocked';
          }
        } else {
          enrollment.allPhasesPassed = true;
          enrollment.status = 'Completed';
          enrollment.completedAt = new Date();
        }
      } else {
        phase.status = 'Rejected';
        phase.adminComment = comment;
        phase.reviewedAt = new Date();
        enrollment.allPhasesPassed = false;
      }

      await enrollment.save();

      await Notification.create({
        userId: enrollment.studentId._id,
        title: `Phase ${phaseNumber} ${phase.status}`,
        message: `${enrollment.internshipId.title}: Phase ${phaseNumber} was ${
          action === 'unlock' ? 'unlocked by admin' : action === 'approve' ? 'approved' : `rejected (${comment})`
        }.`,
        type: action === 'reject' ? 'error' : 'success',
      });

      await sendEmail({
        to: enrollment.studentId.email,
        subject: `Phase ${phaseNumber} ${phase.status} - ${enrollment.internshipId.title}`,
        html: `<p>Hello ${enrollment.studentId.name},</p><p>Your Phase ${phaseNumber} status for <strong>${enrollment.internshipId.title}</strong> is now <strong>${phase.status}</strong>.</p>${comment ? `<p><strong>Admin Comment:</strong> ${comment}</p>` : ''}`,
      });

      await logAudit({
        actorId: req.admin.userId,
        action: action === 'unlock' ? 'UNLOCK_PHASE' : action === 'approve' ? 'APPROVE_PHASE' : 'REJECT_PHASE',
        targetType: 'Enrollment',
        targetId: enrollment._id,
        details: { phaseNumber, comment },
        req,
      });

      return res.json({ message: `Phase ${phaseNumber} ${phase.status}.`, enrollment });
    } catch (err) {
      return next(err);
    }
  }
);

// --- PAYMENTS ---
router.get('/payments', async (req, res, next) => {
  try {
    const { status = '', utr = '' } = req.query;
    const filter = {};
    if (status && status !== 'All') filter.status = String(status);
    if (utr && String(utr).trim()) filter.utr = { $regex: String(utr).trim(), $options: 'i' };

    const payments = await Payment.find(filter)
      .populate('studentId', 'name email phone college')
      .populate('internshipId', 'title category')
      .sort({ createdAt: -1 })
      .lean();

    const mappedPayments = payments.map((p) => ({
      ...p,
      isFree: Number(p.amount) === 0,
    }));

    if (!status || status === 'All' || status === 'Certificate Issued') {
      const freeFilter = { type: 'Complimentary' };
      if (utr && String(utr).trim()) {
        const q = String(utr).trim();
        freeFilter.$or = [
          { certificateNumber: { $regex: q, $options: 'i' } },
          { studentName: { $regex: q, $options: 'i' } },
          { studentEmail: { $regex: q, $options: 'i' } },
        ];
      }
      const freeCerts = await Certificate.find(freeFilter).sort({ issueDate: -1 }).lean();
      freeCerts.forEach((c) => {
        mappedPayments.push({
          _id: `free-${c._id}`,
          utr: c.certificateNumber,
          studentId: { name: c.studentName, email: c.studentEmail },
          internshipId: { title: c.internshipTitle },
          amount: 0,
          isFree: true,
          status: 'Free Certificate',
          createdAt: c.issueDate || c.createdAt,
        });
      });
      mappedPayments.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    return res.json({ payments: mappedPayments });
  } catch (err) {
    return next(err);
  }
});

router.get('/payments/export-csv', async (_req, res, next) => {
  try {
    const payments = await Payment.find()
      .populate('studentId', 'name email phone')
      .populate('internshipId', 'title')
      .sort({ createdAt: -1 })
      .lean();

    const header = 'UTR,Student Name,Student Email,Internship,Amount INR,Status,Submitted At,Verified At\n';
    const rows = payments
      .map((p) => {
        const cols = [
          p.utr,
          p.studentId?.name || '',
          p.studentId?.email || '',
          p.internshipId?.title || '',
          p.amount,
          p.status,
          p.createdAt ? new Date(p.createdAt).toISOString() : '',
          p.verifiedAt ? new Date(p.verifiedAt).toISOString() : '',
        ].map((v) => `"${String(v).replace(/"/g, '""')}"`);
        return cols.join(',');
      })
      .join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="qorvexa-payments.csv"');
    return res.send(header + rows);
  } catch (err) {
    return next(err);
  }
});

router.post('/payments/:id/approve', async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate('studentId')
      .populate('internshipId')
      .populate('enrollmentId');

    if (!payment) return res.status(404).json({ error: 'Payment not found.' });
    if (payment.status !== 'Pending') {
      return res.status(400).json({ error: `Payment is already ${payment.status}.` });
    }

    payment.status = 'Verified';
    payment.verifiedBy = req.admin.userId;
    payment.verifiedAt = new Date();
    await payment.save();

    await Notification.create({
      userId: payment.studentId._id,
      title: 'Payment Verified',
      message: `Your payment (UTR: ${payment.utr}) for ${payment.internshipId.title} has been verified.`,
      type: 'success',
    });

    const { certificate } = await issueCertificate({
      type: 'Paid',
      studentId: payment.studentId._id,
      studentName: payment.studentId.name,
      studentEmail: payment.studentId.email,
      internship: payment.internshipId,
      enrollmentId: payment.enrollmentId._id,
      paymentId: payment._id,
      startDate: payment.enrollmentId.enrolledAt,
      completionDate: payment.enrollmentId.completedAt || new Date(),
      issuedByAdmin: req.admin.userId,
      sendMail: true,
    });

    payment.status = 'Certificate Issued';
    await payment.save();

    await Notification.create({
      userId: payment.studentId._id,
      title: 'Certificate Issued',
      message: `Certificate ${certificate.certificateNumber} for ${payment.internshipId.title} is ready for download.`,
      type: 'success',
    });

    await logAudit({
      actorId: req.admin.userId,
      action: 'APPROVE_PAYMENT_AND_ISSUE_CERT',
      targetType: 'Payment',
      targetId: payment._id,
      details: { utr: payment.utr, certificateNumber: certificate.certificateNumber },
      req,
    });

    return res.json({
      message: 'Payment approved and certificate issued.',
      payment,
      certificate,
    });
  } catch (err) {
    return next(err);
  }
});

const rejectPaymentSchema = z.object({
  reason: z.string().min(3, 'Rejection reason is required').max(300),
});

router.post('/payments/:id/reject', validateBody(rejectPaymentSchema), async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate('studentId')
      .populate('internshipId');
    if (!payment) return res.status(404).json({ error: 'Payment not found.' });
    if (payment.status !== 'Pending') {
      return res.status(400).json({ error: `Payment is already ${payment.status}.` });
    }

    payment.status = 'Rejected';
    payment.rejectionReason = req.validatedBody.reason;
    payment.verifiedBy = req.admin.userId;
    payment.verifiedAt = new Date();
    await payment.save();

    await Notification.create({
      userId: payment.studentId._id,
      title: 'Payment Rejected',
      message: `Payment (UTR: ${payment.utr}) for ${payment.internshipId.title} was rejected: ${payment.rejectionReason}`,
      type: 'error',
    });

    await sendEmail({
      to: payment.studentId.email,
      subject: `Payment Rejected (UTR: ${payment.utr}) - Qorvexa Internships`,
      html: `<p>Hello ${payment.studentId.name},</p><p>Your payment submission (UTR: ${payment.utr}) for <strong>${payment.internshipId.title}</strong> was rejected.</p><p><strong>Reason:</strong> ${payment.rejectionReason}</p><p>You may submit a valid UTR from your dashboard.</p>`,
    });

    await logAudit({
      actorId: req.admin.userId,
      action: 'REJECT_PAYMENT',
      targetType: 'Payment',
      targetId: payment._id,
      details: { utr: payment.utr, reason: payment.rejectionReason },
      req,
    });

    return res.json({ message: 'Payment rejected.', payment });
  } catch (err) {
    return next(err);
  }
});

// --- CERTIFICATES & ADMIN FREE CERTIFICATE ---
router.get('/certificates', async (req, res, next) => {
  try {
    const { search = '', type = '', status = '' } = req.query;
    const filter = {};
    if (type && type !== 'All') filter.type = String(type);
    if (status && status !== 'All') filter.status = String(status);
    if (search && String(search).trim()) {
      const q = String(search).trim();
      filter.$or = [
        { certificateNumber: { $regex: q, $options: 'i' } },
        { studentName: { $regex: q, $options: 'i' } },
        { studentEmail: { $regex: q, $options: 'i' } },
        { internshipTitle: { $regex: q, $options: 'i' } },
      ];
    }

    const [certificates, settings] = await Promise.all([
      Certificate.find(filter)
        .populate('paymentId', 'amount gateway')
        .sort({ issueDate: -1 })
        .lean(),
      Settings.getGlobal(),
    ]);

    const mapped = certificates.map((c) => ({
      ...c,
      amount: c.type === 'Complimentary' ? 0 : (c.paymentId?.amount ?? settings.feeInr ?? 59),
    }));

    return res.json({ certificates: mapped });
  } catch (err) {
    return next(err);
  }
});

const freeCertSchema = z.object({
  studentName: z.string().min(2, 'Student full name is required').max(120),
  studentEmail: z.string().email('Valid email is required'),
  internshipId: z.string().min(10, 'Internship selection is required'),
  startDate: z.string().min(8, 'Start date is required'),
  completionDate: z.string().min(8, 'Completion date is required'),
  reasonNote: z.string().min(3, 'Reason or note is required').max(300),
  linkStudentId: z.string().optional().default(''),
});

router.post('/free-certificates', validateBody(freeCertSchema), async (req, res, next) => {
  try {
    const { studentName, studentEmail, internshipId, startDate, completionDate, reasonNote, linkStudentId } =
      req.validatedBody;

    const start = new Date(startDate);
    const completion = new Date(completionDate);
    const now = new Date();
    // Allow today's date up to end of current day
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    if (Number.isNaN(start.getTime()) || Number.isNaN(completion.getTime())) {
      return res.status(400).json({ error: 'Invalid start or completion date.' });
    }
    if (completion < start) {
      return res.status(400).json({ error: 'Completion date cannot be before start date.' });
    }
    if (completion > endOfToday) {
      return res.status(400).json({ error: 'Completion date cannot be in the future.' });
    }

    const internship = await Internship.findById(internshipId);
    if (!internship) {
      return res.status(404).json({ error: 'Selected internship not found.' });
    }

    let linkedStudentId = null;
    if (linkStudentId) {
      const user = await User.findById(linkStudentId);
      if (user) linkedStudentId = user._id;
    } else {
      const userByEmail = await User.findOne({ email: studentEmail.toLowerCase().trim() });
      if (userByEmail) linkedStudentId = userByEmail._id;
    }

    const { certificate } = await issueCertificate({
      type: 'Complimentary',
      studentId: linkedStudentId,
      studentName,
      studentEmail,
      internship,
      startDate: start,
      completionDate: completion,
      reasonNote,
      issuedByAdmin: req.admin.userId,
      sendMail: true,
    });

    await logAudit({
      actorId: req.admin.userId,
      action: 'ISSUE_FREE_CERTIFICATE',
      targetType: 'Certificate',
      targetId: certificate._id,
      details: {
        certificateNumber: certificate.certificateNumber,
        studentEmail: certificate.studentEmail,
        internshipTitle: certificate.internshipTitle,
        reasonNote,
      },
      req,
    });

    return res.status(201).json({
      message: `Complimentary certificate ${certificate.certificateNumber} generated and emailed.`,
      certificate,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/certificates/:id/download', async (req, res, next) => {
  try {
    const cert = await Certificate.findById(req.params.id);
    if (!cert) return res.status(404).json({ error: 'Certificate not found.' });

    const settings = await Settings.getGlobal();
    const pdfBuffer = await generateCertificatePdfBuffer(cert, settings);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${cert.certificateNumber}.pdf"`);
    return res.send(pdfBuffer);
  } catch (err) {
    return next(err);
  }
});

const revokeSchema = z.object({
  reason: z.string().min(3, 'Revocation reason is required').max(300),
});

router.post('/certificates/:id/revoke', validateBody(revokeSchema), async (req, res, next) => {
  try {
    const cert = await Certificate.findById(req.params.id);
    if (!cert) return res.status(404).json({ error: 'Certificate not found.' });
    if (cert.status === 'Revoked') {
      return res.status(400).json({ error: 'Certificate is already revoked.' });
    }

    cert.status = 'Revoked';
    cert.revokedAt = new Date();
    cert.revokeReason = req.validatedBody.reason;
    await cert.save();

    await logAudit({
      actorId: req.admin.userId,
      action: 'REVOKE_CERTIFICATE',
      targetType: 'Certificate',
      targetId: cert._id,
      details: { certificateNumber: cert.certificateNumber, reason: cert.revokeReason },
      req,
    });

    return res.json({ message: `Certificate ${cert.certificateNumber} revoked.`, certificate: cert });
  } catch (err) {
    return next(err);
  }
});

router.post('/certificates/:id/reissue', async (req, res, next) => {
  try {
    const oldCert = await Certificate.findById(req.params.id);
    if (!oldCert) return res.status(404).json({ error: 'Certificate not found.' });

    if (oldCert.status === 'Valid') {
      oldCert.status = 'Revoked';
      oldCert.revokedAt = new Date();
      oldCert.revokeReason = 'Superseded by reissued certificate';
      await oldCert.save();
    }

    const internship = await Internship.findById(oldCert.internshipId);
    if (!internship) return res.status(404).json({ error: 'Linked internship not found.' });

    const { certificate: newCert } = await issueCertificate({
      type: oldCert.type,
      studentId: oldCert.studentId,
      studentName: oldCert.studentName,
      studentEmail: oldCert.studentEmail,
      internship,
      enrollmentId: oldCert.enrollmentId,
      paymentId: oldCert.paymentId,
      startDate: oldCert.startDate,
      completionDate: oldCert.completionDate,
      reasonNote: req.body?.reasonNote || `Reissued from ${oldCert.certificateNumber}`,
      issuedByAdmin: req.admin.userId,
      reissuedFrom: oldCert._id,
      sendMail: true,
    });

    await logAudit({
      actorId: req.admin.userId,
      action: 'REISSUE_CERTIFICATE',
      targetType: 'Certificate',
      targetId: newCert._id,
      details: {
        oldCertificateNumber: oldCert.certificateNumber,
        newCertificateNumber: newCert.certificateNumber,
      },
      req,
    });

    return res.json({
      message: `Certificate reissued as ${newCert.certificateNumber}.`,
      certificate: newCert,
    });
  } catch (err) {
    return next(err);
  }
});

// --- SETTINGS ---
router.get('/settings', async (_req, res, next) => {
  try {
    const s = await Settings.getGlobal();
    return res.json({
      settings: s,
      razorpayKeysConfigured: Boolean(env.razorpay.keyId && env.razorpay.keySecret),
    });
  } catch (err) {
    return next(err);
  }
});

const settingsSchema = z.object({
  upiId: z.string().min(3, 'UPI ID is required').max(100),
  feeInr: z.coerce.number().min(0, 'Fee must be 0 or greater').max(100000),
  manualReview: z.boolean(),
  autoInspect: z.boolean().optional().default(true),
  showComplimentaryPublicly: z.boolean(),
  razorpayEnabled: z.boolean().optional().default(false),
  contactEmail: z.string().email('Valid contact email is required'),
  accreditationText: z.string().max(300).optional().default(''),
  siteTitle: z.string().min(3, 'Site title is required').max(60, 'Site title must be under 60 chars').optional().default('Qorvexa Internships'),
  defaultMetaDescription: z
    .string()
    .min(10, 'Meta description is required')
    .max(160, 'Meta description must be under 160 chars')
    .optional()
    .default('Project-based virtual internships with 3 GitHub & YouTube phases and QR-verified certificates.'),
  googleSiteVerification: z.string().max(150).optional().default(''),
  announcementEnabled: z.boolean().optional().default(false),
  announcementText: z.string().max(220).optional().default(''),
  signatoryName: z.string().min(2).max(80).optional().default('AS . Rathore'),
  signatoryTitle: z.string().min(2).max(120).optional().default('Founder & Program Head'),
  certificateTheme: z.enum(['navy', 'teal', 'gold']).optional().default('navy'),
});

router.put('/settings', validateBody(settingsSchema), async (req, res, next) => {
  try {
    const s = await Settings.getGlobal();
    Object.assign(s, req.validatedBody);
    await s.save();

    await logAudit({
      actorId: req.admin.userId,
      action: 'UPDATE_SETTINGS',
      targetType: 'Settings',
      targetId: 'global',
      details: req.validatedBody,
      req,
    });

    return res.json({ message: 'Settings updated.', settings: s });
  } catch (err) {
    return next(err);
  }
});

router.post('/settings/upload-qr', uploadImage.single('qr'), verifyImageMagicBytes, async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'QR image file is required.' });
    const s = await Settings.getGlobal();
    s.upiQrPath = req.file.filename;
    await s.save();

    await logAudit({
      actorId: req.admin.userId,
      action: 'UPLOAD_UPI_QR',
      targetType: 'Settings',
      targetId: 'global',
      details: { filename: req.file.filename },
      req,
    });

    return res.json({
      message: 'UPI QR uploaded.',
      upiQrPath: s.upiQrPath,
      upiQrUrl: `/uploads/${s.upiQrPath}`,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/settings/upload-signature', uploadImage.single('signature'), verifyImageMagicBytes, async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Signature image file is required.' });
    const s = await Settings.getGlobal();
    s.signaturePath = req.file.filename;
    await s.save();

    await logAudit({
      actorId: req.admin.userId,
      action: 'UPLOAD_SIGNATURE',
      targetType: 'Settings',
      targetId: 'global',
      details: { filename: req.file.filename },
      req,
    });

    return res.json({
      message: 'Admin signature uploaded.',
      signaturePath: s.signaturePath,
      signatureUrl: `/uploads/${s.signaturePath}`,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/settings/sample-certificate', async (_req, res, next) => {
  try {
    const s = await Settings.getGlobal();
    const now = new Date();
    const fourWeeksAgo = new Date(now.getTime() - 28 * 24 * 60 * 60 * 1000);
    const pdfBuffer = await generateCertificatePdfBuffer(
      {
        certificateNumber: 'QRX-SAMPLE-000001',
        studentName: 'Aarav Sharma',
        internshipTitle: 'Full-Stack Next.js & Express SaaS',
        phasesSnapshot: [
          'Foundation & Architecture Setup',
          'Core Feature Implementation & Validation',
          'Production Polish, Testing & Deployment',
        ],
        startDate: fourWeeksAgo,
        completionDate: now,
        issueDate: now,
        type: 'Paid',
        status: 'Valid',
      },
      s
    );

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="Qorvexa-Sample-Certificate.pdf"');
    return res.send(pdfBuffer);
  } catch (err) {
    return next(err);
  }
});

// --- BLOG POSTS CRUD ---
router.get('/blogs', async (_req, res, next) => {
  try {
    const posts = await BlogPost.find().sort({ createdAt: -1 }).lean();
    return res.json({ posts });
  } catch (err) {
    return next(err);
  }
});

const blogSchema = z.object({
  title: z.string().min(3, 'Title is required').max(120),
  slug: z.string().min(2, 'URL slug is required').max(140),
  metaDescription: z.string().min(10, 'Meta description is required').max(160, 'Max 160 characters'),
  content: z.string().min(20, 'Article content must be at least 20 characters'),
  author: z.string().min(2).max(80).default('Qorvexa Team'),
  isPublished: z.boolean().default(true),
});

router.post('/blogs', validateBody(blogSchema), async (req, res, next) => {
  try {
    const data = req.validatedBody;
    const cleanSlug = slugify(data.slug || data.title);
    const exists = await BlogPost.findOne({ slug: cleanSlug });
    if (exists) {
      return res.status(409).json({ error: `A blog post with URL slug "${cleanSlug}" already exists.` });
    }
    const post = await BlogPost.create({
      ...data,
      slug: cleanSlug,
      publishedAt: data.isPublished ? new Date() : null,
    });
    await logAudit({
      actorId: req.admin.userId,
      action: 'CREATE_BLOG_POST',
      targetType: 'BlogPost',
      targetId: post._id,
      details: { title: post.title, slug: post.slug },
      req,
    });
    return res.status(201).json({ message: 'Blog post created.', post });
  } catch (err) {
    return next(err);
  }
});

router.put('/blogs/:id', validateBody(blogSchema), async (req, res, next) => {
  try {
    const data = req.validatedBody;
    const cleanSlug = slugify(data.slug || data.title);
    const conflict = await BlogPost.findOne({ slug: cleanSlug, _id: { $ne: req.params.id } });
    if (conflict) {
      return res.status(409).json({ error: `URL slug "${cleanSlug}" is already in use.` });
    }
    const post = await BlogPost.findByIdAndUpdate(
      req.params.id,
      { ...data, slug: cleanSlug },
      { new: true, runValidators: true }
    );
    if (!post) return res.status(404).json({ error: 'Blog post not found.' });

    await logAudit({
      actorId: req.admin.userId,
      action: 'UPDATE_BLOG_POST',
      targetType: 'BlogPost',
      targetId: post._id,
      details: { title: post.title, slug: post.slug },
      req,
    });
    return res.json({ message: 'Blog post updated.', post });
  } catch (err) {
    return next(err);
  }
});

router.delete('/blogs/:id', async (req, res, next) => {
  try {
    const post = await BlogPost.findByIdAndDelete(req.params.id);
    if (!post) return res.status(404).json({ error: 'Blog post not found.' });
    await logAudit({
      actorId: req.admin.userId,
      action: 'DELETE_BLOG_POST',
      targetType: 'BlogPost',
      targetId: post._id,
      details: { title: post.title },
      req,
    });
    return res.json({ message: 'Blog post deleted.' });
  } catch (err) {
    return next(err);
  }
});

// --- AUDIT LOGS ---
router.get('/audit-logs/export', async (_req, res, next) => {
  try {
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(1000).lean();
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = ['Time', 'ActorType', 'ActorId', 'Action', 'TargetType', 'TargetId', 'Details', 'IP'];
    const rows = logs.map((l) =>
      [
        esc(new Date(l.createdAt).toISOString()),
        esc(l.actorType),
        esc(l.actorId),
        esc(l.action),
        esc(l.targetType),
        esc(l.targetId),
        esc(JSON.stringify(l.details || {})),
        esc(l.ip),
      ].join(',')
    );
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="qorvexa-audit-logs.csv"');
    return res.send([header.join(','), ...rows].join('\n'));
  } catch (err) {
    return next(err);
  }
});

router.get('/audit-logs', async (_req, res, next) => {
  try {
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(200).lean();
    return res.json({ logs });
  } catch (err) {
    return next(err);
  }
});

// --- GLOBAL SEARCH ---
router.get('/search', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) return res.json({ students: [], certificates: [], payments: [], internships: [] });
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const [students, certificates, payments, internships] = await Promise.all([
      User.find({ $or: [{ name: regex }, { email: regex }, { referralCode: regex }] })
        .select('name email college referralCode')
        .limit(5)
        .lean(),
      Certificate.find({ $or: [{ certificateNumber: regex }, { studentName: regex }] })
        .select('certificateNumber studentName internshipTitle status')
        .limit(5)
        .lean(),
      Payment.find({ $or: [{ utr: regex }, { razorpayPaymentId: regex }] })
        .select('utr razorpayPaymentId amount status')
        .limit(5)
        .lean(),
      Internship.find({ $or: [{ title: regex }, { category: regex }] })
        .select('title category slug')
        .limit(5)
        .lean(),
    ]);
    return res.json({ students, certificates, payments, internships });
  } catch (err) {
    return next(err);
  }
});

// --- EMAIL BROADCAST ---
const broadcastSchema = z.object({
  subject: z.string().min(3).max(150),
  message: z.string().min(10).max(4000),
});

router.post('/broadcast', validateBody(broadcastSchema), async (req, res, next) => {
  try {
    const { subject, message } = req.validatedBody;
    const students = await User.find({ isEmailVerified: true }).select('email name').lean();
    let sentCount = 0;
    for (const st of students) {
      const result = await sendEmail({
        to: st.email,
        subject,
        html: `<p>Hi ${st.name},</p><p>${message.replace(/\n/g, '<br/>')}</p><p>— Qorvexa Internships</p>`,
      });
      if (result.sent) sentCount += 1;
    }
    await logAudit({
      actorId: req.admin.userId,
      action: 'ADMIN_BROADCAST',
      targetType: 'User',
      details: { subject, totalRecipients: students.length, sentCount },
      req,
    });
    return res.json({
      message: `Broadcast processed for ${students.length} verified student(s) (${sentCount} emailed via SMTP).`,
      totalRecipients: students.length,
      sentCount,
    });
  } catch (err) {
    return next(err);
  }
});

// --- PRINTABLE QR POSTER ---
router.get('/poster-qr', async (req, res, next) => {
  try {
    const targetUrl = String(req.query.url || env.frontendUrl || 'http://localhost:3000').trim();
    const dataUrl = await QRCode.toDataURL(targetUrl, {
      width: 320,
      margin: 2,
      color: { dark: '#0e2a33', light: '#ffffff' },
    });
    const settings = await Settings.getGlobal();
    return res.json({
      qrDataUrl: dataUrl,
      targetUrl,
      siteTitle: settings.siteTitle || 'Qorvexa',
      feeInr: settings.feeInr ?? 59,
    });
  } catch (err) {
    return next(err);
  }
});

// --- BACKUPS ---
router.get('/backups', async (_req, res, next) => {
  try {
    return res.json({ backups: listBackups() });
  } catch (err) {
    return next(err);
  }
});

router.post('/backups/run', async (req, res, next) => {
  try {
    const result = await runDatabaseBackup({ manual: true });
    await logAudit({
      actorId: req.admin.userId,
      action: 'RUN_BACKUP',
      targetType: 'Backup',
      details: result,
      req,
    });
    return res.json({ message: `Backup created: ${result.filename}`, backup: result });
  } catch (err) {
    return next(err);
  }
});

router.get('/backups/:filename', async (req, res, next) => {
  try {
    const filePath = getBackupFilePath(req.params.filename);
    if (!filePath) return res.status(404).json({ error: 'Backup file not found.' });
    return res.download(filePath);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
