const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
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
const EmailLog = require('../models/EmailLog');
const BlogPost = require('../models/BlogPost');
const Testimonial = require('../models/Testimonial');
const ContactMessage = require('../models/ContactMessage');
const { verifyAdmin, requireMainAdmin, isAllowedAdminRole, timingSafeEqualStr } = require('../middleware/auth');
const { adminLoginLimiter, otpLimiter } = require('../middleware/rateLimit');
const { validateBody, extractYouTubeVideoId, githubBreaker } = require('../middleware/validate');
const { getLatencyMetrics } = require('../middleware/observability');
const { uploadImage, uploadCsv, verifyImageMagicBytes, uploadsDir } = require('../middleware/upload');
const { issueCertificate } = require('../services/certificate');
const { generateCertificatePdfBuffer } = require('../services/pdf');
const { sendEmail, escapeHtml, renderEmailTemplate } = require('../services/email');
const { logAudit } = require('../services/audit');
const { runPhase1Reminders } = require('../services/reminders');
const { runDatabaseBackup, listBackups, getBackupFilePath } = require('../utils/backup');
const { calculateDiscountedFee } = require('../utils/pricing');
const { decryptField } = require('../utils/crypto');
const { BoundedTtlCache, publicCache } = require('../utils/cache');
const { scheduleGuardRefresh, singleflight, getDbGuardStats } = require('../utils/dbGuards');
const { enqueueEmail, getEmailQueueStats } = require('../utils/emailQueue');

const adminReportCache = new BoundedTtlCache({ maxEntries: 20, defaultTtlMs: 60000 });

const router = express.Router();

// Automatically invalidate public API TTL cache after any successful admin mutation
router.use((req, res, next) => {
  if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH' || req.method === 'DELETE') {
    res.on('finish', () => {
      if (res.statusCode >= 200 && res.statusCode < 400) {
        publicCache.clear();
        adminReportCache.clear();
        scheduleGuardRefresh();
      }
    });
  }
  return next();
});

function setAdminCookie(res, adminId, tokenVersion = 0, sessionRole = 'main', sessionEmail = '') {
  const token = jwt.sign(
    { id: adminId, role: 'admin', sessionRole, sessionEmail, tokenVersion },
    env.jwtAdminSecret,
    {
      algorithm: 'HS256',
      expiresIn: env.adminJwtExpiresIn,
    }
  );
  res.cookie('qorvexa_admin_token', token, {
    httpOnly: true,
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
    secure: env.nodeEnv === 'production',
    partitioned: env.nodeEnv === 'production',
    path: '/',
    maxAge: 8 * 60 * 60 * 1000,
  });
}

function escapeRegex(value) {
  return String(value ?? '').slice(0, 120).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function safeCsvCell(value) {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

function slugify(str) {
  return String(str)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function hashOtp(val) {
  return crypto.createHash('sha256').update(String(val)).digest('hex');
}

function generateAdminOtp() {
  return String(crypto.randomInt(100000, 999999));
}

function maskEmail(email) {
  const [local, domain] = String(email || '').split('@');
  if (!local || !domain) return '';
  const visible = local.length <= 2 ? local[0] : local.slice(0, 2);
  return `${visible}${'*'.repeat(Math.max(2, Math.min(5, local.length - visible.length)))}@${domain}`;
}

function sendCoAdminLoginAlert(mainAdmin, req) {
  const mainEmail = (mainAdmin?.email || env.adminEmail || '').trim().toLowerCase();
  if (!mainEmail) return;
  const ip =
    String(req.headers['x-forwarded-for'] || req.ip || 'Unknown').split(',')[0].trim();
  const when = new Date().toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  });
  sendEmail({
    to: mainEmail,
    variant: 'admin',
    subject: 'Security Alert: Co-Admin Signed In',
    html: renderEmailTemplate({
      variant: 'admin',
      badge: 'Security Alert',
      title: 'Co-Admin just signed in',
      greeting: `Hi ${mainAdmin.name || 'Main Admin'},`,
      intro: 'Your single <strong>Co-Admin</strong> logged into the Qorvexa Admin Portal.',
      metaRows: [
        { label: 'Co-Admin Name', value: mainAdmin.coAdminName || 'Co-Admin' },
        { label: 'Co-Admin Gmail', value: maskEmail(mainAdmin.coAdminEmail) },
        { label: 'Time (IST)', value: when },
        { label: 'IP Address', value: ip },
      ],
      note: 'If you did not expect this login, open <strong>Admin → Settings</strong> and click <strong>Remove Co-Admin</strong> to revoke access immediately.',
      footerText: 'Qorvexa Admin Security • Instant Login Notice',
    }),
  }).catch(() => {});
}

const adminLoginSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  password: z.string().min(1, 'Password is required'),
  email: z.string().email('Valid Gmail/email is required').optional().or(z.literal('')),
});

router.post('/login', adminLoginLimiter, validateBody(adminLoginSchema), async (req, res, next) => {
  try {
    const { userId, password, email } = req.validatedBody;
    const admin = await Admin.findOne({ userId: userId.trim() });

    if (!admin) {
      return res.status(401).json({ error: 'Invalid admin credentials.' });
    }

    if (!isAllowedAdminRole(admin)) {
      await logAudit({
        actorType: 'system',
        actorId: admin.userId,
        action: 'ADMIN_LOGIN_BLOCKED_ROLE',
        targetType: 'Admin',
        targetId: admin._id,
        details: { role: admin.role || 'unknown' },
        req,
      });
      return res.status(403).json({
        error: 'Access denied: Only the Main Admin and the single Co-Admin can log in.',
      });
    }

    const totalAdmins = await Admin.countDocuments();
    if (totalAdmins > 2) {
      const allowedDocs = await Admin.find({ role: { $in: ['main', 'co_admin'] } })
        .sort({ createdAt: 1 })
        .limit(2)
        .select('_id')
        .lean();
      const allowedIds = new Set(allowedDocs.map((d) => String(d._id)));
      if (!allowedIds.has(String(admin._id))) {
        await logAudit({
          actorType: 'system',
          actorId: admin.userId,
          action: 'ADMIN_LOGIN_BLOCKED_LIMIT',
          targetType: 'Admin',
          targetId: admin._id,
          details: { totalAdmins },
          req,
        });
        return res.status(403).json({
          error: 'Admin limit reached (1 Main Admin + 1 Co-Admin). Additional admin logins are blocked.',
        });
      }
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
        const alertEmail = (admin.email || env.adminEmail || '').trim().toLowerCase();
        if (alertEmail) {
          const ip = String(req.headers['x-forwarded-for'] || req.ip || 'Unknown').split(',')[0].trim();
          sendEmail({
            to: alertEmail,
            variant: 'admin',
            subject: 'Security Alert: Admin Account Locked (5 Failed Attempts)',
            html: renderEmailTemplate({
              variant: 'admin',
              badge: 'Lockout Alert',
              title: 'Admin login temporarily locked',
              greeting: `Hi ${admin.name || 'Main Admin'},`,
              intro: 'Someone entered the wrong admin password <strong>5 times</strong>. Login is paused for 15 minutes.',
              metaRows: [
                { label: 'Account', value: admin.userId },
                { label: 'IP Address', value: ip },
                { label: 'Lock Duration', value: '15 minutes' },
              ],
              note: 'If this was not you, rotate your <code>ADMIN_PASSWORD</code> and re-run seed.',
            }),
          }).catch(() => {});
        }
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

    const requireOtp = admin.requireEmailOtp !== false;
    const providedEmail = (email || '').trim().toLowerCase();
    const mainEmail = (admin.email || env.adminEmail || '').trim().toLowerCase();
    const coEmail = (admin.coAdminEmail || '').trim().toLowerCase();

    // Determine whether this sign-in is Main Admin or the single Co-Admin
    let sessionRole = admin.role; // 'main' (or legacy separate 'co_admin')
    let targetEmail = mainEmail;
    let greetingName = admin.name;

    if (admin.role === 'main') {
      if (providedEmail) {
        if (coEmail && providedEmail === coEmail) {
          sessionRole = 'co_admin';
          targetEmail = coEmail;
          greetingName = admin.coAdminName || 'Co-Admin';
        } else if (mainEmail && providedEmail === mainEmail) {
          sessionRole = 'main';
          targetEmail = mainEmail;
          greetingName = admin.name;
        } else if (!mainEmail) {
          // Initial first-time link for Main Admin Gmail
          sessionRole = 'main';
          targetEmail = providedEmail;
          admin.email = providedEmail;
        } else {
          await logAudit({
            actorType: 'system',
            actorId: admin.userId,
            action: 'ADMIN_LOGIN_UNAUTHORIZED_EMAIL',
            targetType: 'Admin',
            targetId: admin._id,
            details: { emailMasked: maskEmail(providedEmail) },
            req,
          });
          return res.status(403).json({
            error:
              'This Gmail is not authorized. Only the Main Admin Gmail and the single Co-Admin Gmail can log in.',
          });
        }
      }
    }

    if (requireOtp) {
      if (!targetEmail) {
        await admin.save();
        return res.json({
          requiresEmailSetup: true,
          message: 'Enter your Admin Gmail address to link and receive a 6-digit verification OTP.',
        });
      }

      const isCoAdminSlot = admin.role === 'main' && sessionRole === 'co_admin';
      const otp = generateAdminOtp();
      const otpHashVal = hashOtp(otp);
      const otpExp = new Date(Date.now() + 10 * 60 * 1000);

      if (isCoAdminSlot) {
        admin.coAdminOtpCodeHash = otpHashVal;
        admin.coAdminOtpExpiresAt = otpExp;
        admin.coAdminOtpAttempts = 0;
      } else {
        admin.otpCodeHash = otpHashVal;
        admin.otpExpiresAt = otpExp;
        admin.otpAttempts = 0;
      }
      await admin.save();

      const emailResult = await sendEmail({
        to: targetEmail,
        subject: `${isCoAdminSlot ? 'Co-Admin' : 'Admin'} Login OTP — ${otp}`,
        html: renderEmailTemplate({
          variant: 'admin',
          badge: isCoAdminSlot ? 'Co-Admin Security' : 'Admin Security',
          title: isCoAdminSlot ? 'Co-Admin sign-in code' : 'Admin sign-in code',
          greeting: `Hi ${greetingName},`,
          intro: `Enter this code to access Qorvexa as <strong>${isCoAdminSlot ? 'Co-Admin' : 'Main Admin'}</strong>:`,
          otpCode: otp,
          note: 'Expires in <strong>10 minutes</strong>. Not you? Contact the Main Admin immediately.',
          footerText: 'Qorvexa Admin Portal • 2-Step Verification',
        }),
      });

      await logAudit({
        actorType: 'admin',
        actorId: admin.userId,
        action: isCoAdminSlot ? 'CO_ADMIN_OTP_SENT' : 'ADMIN_OTP_SENT',
        targetType: 'Admin',
        targetId: admin._id,
        details: {
          sessionRole,
          emailMasked: maskEmail(targetEmail),
          smtpConfigured: Boolean(emailResult.smtpConfigured),
        },
        req,
      });

      if (emailResult.smtpConfigured && !emailResult.sent) {
        if (isCoAdminSlot) {
          admin.coAdminOtpCodeHash = null;
          admin.coAdminOtpExpiresAt = null;
        } else {
          admin.otpCodeHash = null;
          admin.otpExpiresAt = null;
        }
        await admin.save();
        return res.status(502).json({
          error: 'Could not send Admin OTP email. Gmail rejected SMTP login — verify your 16-char App Password in .env and restart the backend.',
        });
      }

      const response = {
        requiresOtp: true,
        sessionRole,
        emailMasked: maskEmail(targetEmail),
        message: `A 6-digit ${isCoAdminSlot ? 'Co-Admin' : 'Main Admin'} OTP has been sent to ${maskEmail(targetEmail)}.`,
      };
      if (!emailResult.smtpConfigured && env.nodeEnv !== 'production') {
        response.devOtp = otp;
        response.devOtpNotice = 'SMTP is not configured in .env — use this development OTP.';
        console.log(`[DEV ${isCoAdminSlot ? 'CO-ADMIN' : 'ADMIN'} OTP] ${targetEmail} => ${otp}`);
      }
      return res.json(response);
    }

    const isCoAdminSlot = admin.role === 'main' && sessionRole === 'co_admin';
    if (isCoAdminSlot) {
      admin.coAdminLastLoginAt = new Date();
    } else {
      admin.lastLoginAt = new Date();
    }
    await admin.save();

    setAdminCookie(
      res,
      admin._id.toString(),
      isCoAdminSlot ? admin.coAdminTokenVersion || 0 : admin.tokenVersion || 0,
      sessionRole,
      targetEmail
    );
    await logAudit({
      actorType: 'admin',
      actorId: admin.userId,
      action: isCoAdminSlot ? 'CO_ADMIN_LOGIN' : 'ADMIN_LOGIN',
      targetType: 'Admin',
      targetId: admin._id,
      details: { sessionRole, emailMasked: maskEmail(targetEmail) },
      req,
    });

    if (isCoAdminSlot) {
      sendCoAdminLoginAlert(admin, req);
    }

    return res.json({
      message: `${isCoAdminSlot ? 'Co-Admin' : 'Admin'} logged in successfully.`,
      admin: { userId: admin.userId, name: greetingName, role: sessionRole, email: targetEmail },
    });
  } catch (err) {
    return next(err);
  }
});

const adminVerifyOtpSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  otp: z.string().regex(/^\d{6}$/, 'OTP must be exactly 6 digits'),
  email: z.string().email('Valid Gmail/email is required').optional().or(z.literal('')),
});

router.post('/verify-otp', otpLimiter, validateBody(adminVerifyOtpSchema), async (req, res, next) => {
  try {
    const { userId, otp, email } = req.validatedBody;
    const admin = await Admin.findOne({ userId: userId.trim() });
    if (!admin) {
      return res.status(401).json({ error: 'Invalid admin session.' });
    }
    if (!isAllowedAdminRole(admin)) {
      return res.status(403).json({
        error: 'Access denied: Only the Main Admin and the single Co-Admin can log in.',
      });
    }

    const providedEmail = (email || '').trim().toLowerCase();
    const coEmail = (admin.coAdminEmail || '').trim().toLowerCase();
    const isCoAdminSlot = Boolean(admin.role === 'main' && coEmail && providedEmail && providedEmail === coEmail);

    const hashField = isCoAdminSlot ? 'coAdminOtpCodeHash' : 'otpCodeHash';
    const expiresField = isCoAdminSlot ? 'coAdminOtpExpiresAt' : 'otpExpiresAt';
    const attemptsField = isCoAdminSlot ? 'coAdminOtpAttempts' : 'otpAttempts';

    const storedHash = admin[hashField];
    const storedExpires = admin[expiresField];
    const storedAttempts = admin[attemptsField] || 0;

    if (!storedHash || !storedExpires || storedExpires.getTime() < Date.now()) {
      return res.status(400).json({ error: 'OTP has expired. Please request a new OTP.' });
    }
    if (storedAttempts >= 5) {
      await Admin.updateOne(
        { _id: admin._id },
        { $set: { [hashField]: null, [expiresField]: null } }
      );
      return res.status(429).json({ error: 'Too many invalid OTP attempts. Please sign in again to get a new code.' });
    }
    const otpHash = hashOtp(otp);
    if (!timingSafeEqualStr(otpHash, storedHash)) {
      const bumped = await Admin.findByIdAndUpdate(
        admin._id,
        { $inc: { [attemptsField]: 1 } },
        { new: true }
      );
      const count = bumped ? bumped[attemptsField] || 0 : storedAttempts + 1;
      if (count >= 5) {
        await Admin.updateOne(
          { _id: admin._id },
          { $set: { [hashField]: null, [expiresField]: null } }
        );
        return res.status(429).json({ error: 'OTP locked after 5 failed attempts. Please sign in again.' });
      }
      return res.status(400).json({ error: `Invalid OTP code. (${Math.max(0, 5 - count)} attempt(s) left)` });
    }

    // Atomic single-use OTP claim
    const setPayload = isCoAdminSlot
      ? {
          coAdminVerified: true,
          coAdminOtpCodeHash: null,
          coAdminOtpExpiresAt: null,
          coAdminOtpAttempts: 0,
          coAdminLastLoginAt: new Date(),
        }
      : {
          isEmailVerified: true,
          otpCodeHash: null,
          otpExpiresAt: null,
          otpAttempts: 0,
          lastLoginAt: new Date(),
        };

    const verifiedAdmin = await Admin.findOneAndUpdate(
      {
        _id: admin._id,
        [hashField]: otpHash,
        [expiresField]: { $gt: new Date() },
      },
      { $set: setPayload },
      { new: true }
    );
    if (!verifiedAdmin) {
      return res.status(400).json({ error: 'OTP has already been used or expired.' });
    }

    const sessionRole = isCoAdminSlot ? 'co_admin' : verifiedAdmin.role;
    const sessionEmail = isCoAdminSlot ? verifiedAdmin.coAdminEmail : verifiedAdmin.email;
    const sessionName = isCoAdminSlot ? verifiedAdmin.coAdminName || 'Co-Admin' : verifiedAdmin.name;
    const tokenVer = isCoAdminSlot ? verifiedAdmin.coAdminTokenVersion || 0 : verifiedAdmin.tokenVersion || 0;

    setAdminCookie(res, verifiedAdmin._id.toString(), tokenVer, sessionRole, sessionEmail || '');
    await logAudit({
      actorType: 'admin',
      actorId: verifiedAdmin.userId,
      action: isCoAdminSlot ? 'CO_ADMIN_LOGIN_OTP_VERIFIED' : 'ADMIN_LOGIN_OTP_VERIFIED',
      targetType: 'Admin',
      targetId: verifiedAdmin._id,
      details: { sessionRole, emailMasked: maskEmail(sessionEmail) },
      req,
    });

    if (isCoAdminSlot) {
      sendCoAdminLoginAlert(verifiedAdmin, req);
    }

    return res.json({
      message: `${isCoAdminSlot ? 'Co-Admin' : 'Main Admin'} verified and logged in successfully.`,
      admin: {
        userId: verifiedAdmin.userId,
        name: sessionName,
        role: sessionRole,
        email: sessionEmail || '',
        isEmailVerified: true,
      },
    });
  } catch (err) {
    return next(err);
  }
});

const adminResendOtpSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  email: z.string().email('Valid Gmail/email is required').optional().or(z.literal('')),
});

router.post('/resend-otp', otpLimiter, validateBody(adminResendOtpSchema), async (req, res, next) => {
  try {
    const admin = await Admin.findOne({ userId: req.validatedBody.userId.trim() });
    const genericRes = {
      message: 'If your admin account has a pending verification, a new 6-digit OTP has been sent.',
    };
    const providedEmail = (req.validatedBody.email || '').trim().toLowerCase();
    const isCoAdminSlot = Boolean(
      admin && admin.role === 'main' && admin.coAdminEmail && providedEmail && providedEmail === admin.coAdminEmail.toLowerCase()
    );
    const targetEmail = isCoAdminSlot ? admin?.coAdminEmail : admin?.email;
    const hashField = isCoAdminSlot ? 'coAdminOtpCodeHash' : 'otpCodeHash';
    const expiresField = isCoAdminSlot ? 'coAdminOtpExpiresAt' : 'otpExpiresAt';
    const attemptsField = isCoAdminSlot ? 'coAdminOtpAttempts' : 'otpAttempts';

    if (admin && targetEmail && admin[hashField]) {
      const remainingMs = admin[expiresField] ? admin[expiresField].getTime() - Date.now() : 0;
      if (remainingMs > 9 * 60 * 1000) {
        return res.json(genericRes);
      }
      const otp = generateAdminOtp();
      admin[hashField] = hashOtp(otp);
      admin[expiresField] = new Date(Date.now() + 10 * 60 * 1000);
      if (remainingMs <= 0) {
        admin[attemptsField] = 0;
      }
      await admin.save();

      const emailResult = await sendEmail({
        to: targetEmail,
        subject: `New ${isCoAdminSlot ? 'Co-Admin' : 'Admin'} OTP — ${otp}`,
        html: renderEmailTemplate({
          variant: 'admin',
          badge: isCoAdminSlot ? 'New Co-Admin OTP' : 'New Admin OTP',
          title: 'Your fresh sign-in code',
          intro: `Enter this 6-digit code to sign in as <strong>${isCoAdminSlot ? 'Co-Admin' : 'Main Admin'}</strong>:`,
          otpCode: otp,
          note: 'Expires in <strong>10 minutes</strong>. Previous codes are invalid.',
          footerText: 'Qorvexa Admin Portal • 2-Step Verification',
        }),
      });
      if (emailResult.smtpConfigured && !emailResult.sent) {
        return res.status(502).json({
          error: 'Could not resend Admin OTP email. Gmail rejected SMTP login — verify your App Password in .env.',
        });
      }
      if (!emailResult.smtpConfigured && env.nodeEnv !== 'production') {
        genericRes.devOtp = otp;
        genericRes.devOtpNotice = 'SMTP is not configured in .env — use this development OTP.';
        console.log(`[DEV ${isCoAdminSlot ? 'CO-ADMIN' : 'ADMIN'} OTP RESEND] ${targetEmail} => ${otp}`);
      }
    }
    return res.json(genericRes);
  } catch (err) {
    return next(err);
  }
});

// Every route below requires the admin JWT
router.use(verifyAdmin);

router.param('id', (req, res, next, val) => {
  if (!mongoose.isValidObjectId(val)) {
    return res.status(400).json({ error: 'Invalid resource ID.' });
  }
  return next();
});
router.param('enrollmentId', (req, res, next, val) => {
  if (!mongoose.isValidObjectId(val)) {
    return res.status(400).json({ error: 'Invalid enrollment ID.' });
  }
  return next();
});

router.post('/logout', async (req, res) => {
  try {
    const incField =
      req.admin?.role === 'co_admin' ? { coAdminTokenVersion: 1 } : { tokenVersion: 1 };
    if (req.admin?._id) {
      await Admin.findByIdAndUpdate(req.admin._id, { $inc: incField });
    }
  } catch {
    // Still clear the browser cookie even if DB bump fails
  }
  res.clearCookie('qorvexa_admin_token', { path: '/' });
  return res.json({ message: 'Admin logged out and session revoked.' });
});

router.post('/logout-all', async (req, res, next) => {
  try {
    const incFields =
      req.admin.role === 'main'
        ? { tokenVersion: 1, coAdminTokenVersion: 1 }
        : { coAdminTokenVersion: 1 };
    await Admin.findByIdAndUpdate(req.admin._id, { $inc: incFields });
    await logAudit({
      actorId: req.admin.userId,
      action: req.admin.role === 'main' ? 'LOGOUT_ALL_ADMIN_SESSIONS' : 'LOGOUT_ALL_CO_ADMIN_SESSIONS',
      targetType: 'Admin',
      targetId: req.admin._id,
      req,
    });
    res.clearCookie('qorvexa_admin_token', { path: '/' });
    return res.json({
      message:
        req.admin.role === 'main'
          ? 'All Main Admin and Co-Admin sessions invalidated.'
          : 'All Co-Admin sessions invalidated.',
    });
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

const adminEmailSchema = z.object({
  email: z.string().email('Valid Gmail/email address is required'),
  currentPassword: z.string().min(1, 'Current admin password is required'),
  requireEmailOtp: z.boolean().optional().default(true),
});

router.put('/security-email', requireMainAdmin, validateBody(adminEmailSchema), async (req, res, next) => {
  try {
    const { email, currentPassword, requireEmailOtp } = req.validatedBody;
    const admin = await Admin.findById(req.admin._id);
    if (!admin) return res.status(404).json({ error: 'Admin account not found.' });
    const passwordOk = await bcrypt.compare(currentPassword, admin.passwordHash);
    if (!passwordOk) {
      return res.status(401).json({ error: 'Current admin password is incorrect.' });
    }
    admin.email = email.trim().toLowerCase();
    admin.requireEmailOtp = Boolean(requireEmailOtp);
    await admin.save();

    await logAudit({
      actorId: req.admin.userId,
      action: 'UPDATE_ADMIN_EMAIL',
      targetType: 'Admin',
      targetId: admin._id,
      details: { emailMasked: maskEmail(admin.email), requireEmailOtp: admin.requireEmailOtp },
      req,
    });
    return res.json({
      message: 'Admin Gmail verification settings updated.',
      email: admin.email,
      requireEmailOtp: admin.requireEmailOtp,
    });
  } catch (err) {
    return next(err);
  }
});

// --- ADMIN TEAM (HARD CAP: 1 MAIN ADMIN + 1 CO-ADMIN GMAIL = 2 TOTAL) ---
const createCoAdminSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required').max(80),
  email: z.string().trim().email('Valid Gmail/email address is required'),
});

router.get('/team', async (req, res, next) => {
  try {
    const mainDoc = await Admin.findOne({ role: 'main' })
      .select(
        'userId name role email isEmailVerified lastLoginAt createdAt coAdminEmail coAdminName coAdminVerified coAdminLastLoginAt coAdminCreatedAt'
      )
      .lean();
    const hasCoAdmin = Boolean(mainDoc && mainDoc.coAdminEmail);
    const usedSlots = (mainDoc ? 1 : 0) + (hasCoAdmin ? 1 : 0);

    return res.json({
      maxAdmins: 2,
      maxCoAdmins: 1,
      usedSlots,
      sharedUserId: mainDoc ? mainDoc.userId : env.adminUserId,
      canCreateCoAdmin: req.admin.role === 'main' && !hasCoAdmin,
      currentRole: req.admin.role,
      mainAdmin: mainDoc
        ? {
            userId: mainDoc.userId,
            name: mainDoc.name,
            role: 'main',
            emailMasked: maskEmail(mainDoc.email),
            isEmailVerified: Boolean(mainDoc.isEmailVerified),
            lastLoginAt: mainDoc.lastLoginAt,
            createdAt: mainDoc.createdAt,
          }
        : null,
      coAdmin: hasCoAdmin
        ? {
            userId: mainDoc.userId,
            name: mainDoc.coAdminName || 'Co-Admin',
            role: 'co_admin',
            emailMasked: maskEmail(mainDoc.coAdminEmail),
            isEmailVerified: Boolean(mainDoc.coAdminVerified),
            lastLoginAt: mainDoc.coAdminLastLoginAt,
            createdAt: mainDoc.coAdminCreatedAt,
          }
        : null,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/co-admin', requireMainAdmin, validateBody(createCoAdminSchema), async (req, res, next) => {
  try {
    const { name, email } = req.validatedBody;
    const normalizedEmail = email.toLowerCase();

    const mainAdmin = await Admin.findOne({ role: 'main' });
    if (!mainAdmin) {
      return res.status(404).json({ error: 'Main Admin account not found.' });
    }
    if (mainAdmin.email && normalizedEmail === mainAdmin.email.toLowerCase()) {
      return res.status(400).json({ error: 'Co-Admin Gmail must be different from the Main Admin Gmail.' });
    }

    // Atomic single-slot claim: only succeeds if coAdminEmail is currently empty
    const updated = await Admin.findOneAndUpdate(
      { _id: mainAdmin._id, $or: [{ coAdminEmail: '' }, { coAdminEmail: null }, { coAdminEmail: { $exists: false } }] },
      {
        $set: {
          coAdminEmail: normalizedEmail,
          coAdminName: name,
          coAdminVerified: false,
          coAdminOtpCodeHash: null,
          coAdminOtpExpiresAt: null,
          coAdminOtpAttempts: 0,
          coAdminCreatedAt: new Date(),
        },
        $inc: { coAdminTokenVersion: 1 },
      },
      { new: true }
    );

    if (!updated) {
      return res.status(409).json({
        error: 'Limit reached: only 1 Co-Admin Gmail is allowed (2 total admins max). Remove the existing Co-Admin first to replace it.',
      });
    }

    await logAudit({
      actorType: 'admin',
      actorId: req.admin.userId,
      action: 'CO_ADMIN_EMAIL_ADDED',
      targetType: 'Admin',
      targetId: updated._id,
      details: { coAdminName: name, emailMasked: maskEmail(normalizedEmail) },
      req,
    });

    const loginUrl = `${env.frontendUrl || 'http://localhost:3000'}/admin/login`;
    await sendEmail({
      to: normalizedEmail,
      subject: 'Your Qorvexa Co-Admin Access is Ready',
      html: renderEmailTemplate({
        variant: 'admin',
        badge: 'Co-Admin Access',
        title: 'You are now the Co-Admin',
        greeting: `Hi ${name},`,
        intro: 'The Main Admin added your Gmail as the single <strong>Co-Admin</strong> for Qorvexa.',
        details: [
          { label: 'Login User ID', value: updated.userId },
          { label: 'Your Gmail', value: normalizedEmail },
          { label: 'Role', value: 'Co-Admin (OTP Required)' },
        ],
        ctaLabel: 'Open Admin Login',
        ctaUrl: loginUrl,
        note: 'Use the shared Admin User ID & Password along with your Gmail above. Your 6-digit OTP will be sent here.',
        footerText: 'Qorvexa Admin Portal • Strictly 1 Main Admin + 1 Co-Admin',
      }),
    }).catch(() => {});

    return res.status(201).json({
      message: 'Co-Admin Gmail added! Admin team limit is now full (2/2).',
      coAdmin: {
        userId: updated.userId,
        name: updated.coAdminName,
        role: 'co_admin',
        emailMasked: maskEmail(updated.coAdminEmail),
        isEmailVerified: false,
        createdAt: updated.coAdminCreatedAt,
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.delete('/co-admin', requireMainAdmin, async (req, res, next) => {
  try {
    const mainAdmin = await Admin.findOne({ role: 'main' });
    if (!mainAdmin || !mainAdmin.coAdminEmail) {
      return res.status(404).json({ error: 'No Co-Admin Gmail is currently configured.' });
    }
    const oldMasked = maskEmail(mainAdmin.coAdminEmail);
    await Admin.findByIdAndUpdate(mainAdmin._id, {
      $set: {
        coAdminEmail: '',
        coAdminName: '',
        coAdminVerified: false,
        coAdminOtpCodeHash: null,
        coAdminOtpExpiresAt: null,
        coAdminOtpAttempts: 0,
        coAdminLastLoginAt: null,
        coAdminCreatedAt: null,
      },
      $inc: { coAdminTokenVersion: 1 },
    });
    await logAudit({
      actorType: 'admin',
      actorId: req.admin.userId,
      action: 'CO_ADMIN_REMOVED',
      targetType: 'Admin',
      targetId: mainAdmin._id,
      details: { emailMasked: oldMasked },
      req,
    });
    return res.json({
      message: `Co-Admin (${oldMasked}) removed and logged out immediately. The single Co-Admin slot is now open.`,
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
      phone: decryptField(u.phone),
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

    const esc = safeCsvCell;
    const header = ['Name', 'Email', 'Phone', 'College', 'Verified', 'Enrollments', 'Certificates', 'Joined'];
    const rows = users.map((u) =>
      [
        esc(u.name),
        esc(u.email),
        esc(decryptField(u.phone)),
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
    const cacheKey = 'admin:dashboard:v1';
    const cached = adminReportCache.get(cacheKey);
    if (cached) {
      return res.json({ ...cached, cached: true });
    }

    const payload = await singleflight(`sf:${cacheKey}`, async () => {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setHours(0, 0, 0, 0);
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
      const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

      // Batched via $facet aggregations (slashed from 16 queries down to 6)
      const [
        userFacet,
        enrollmentFacet,
        paymentFacet,
        certificateFacet,
        settingsDoc,
        lockoutEvents,
      ] = await Promise.all([
        User.aggregate([
          {
            $facet: {
              total: [{ $count: 'n' }],
              verified: [{ $match: { isEmailVerified: true } }, { $count: 'n' }],
            },
          },
        ]),
        Enrollment.aggregate([
          {
            $facet: {
              total: [{ $count: 'n' }],
              phase1: [
                { $match: { phases: { $elemMatch: { phaseNumber: 1, status: 'Passed' } } } },
                { $count: 'n' },
              ],
              phase2: [
                { $match: { phases: { $elemMatch: { phaseNumber: 2, status: 'Passed' } } } },
                { $count: 'n' },
              ],
              completed: [{ $match: { allPhasesPassed: true } }, { $count: 'n' }],
              daily: [
                { $match: { createdAt: { $gte: sevenDaysAgo } } },
                {
                  $group: {
                    _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                    count: { $sum: 1 },
                  },
                },
              ],
            },
          },
        ]),
        Payment.aggregate([
          {
            $facet: {
              pending: [{ $match: { status: 'Pending' } }, { $count: 'n' }],
              paid: [
                { $match: { status: { $in: ['Verified', 'Certificate Issued'] } } },
                { $group: { _id: null, count: { $sum: 1 }, total: { $sum: '$amount' } } },
              ],
              rejected24h: [
                { $match: { status: 'Rejected', createdAt: { $gte: last24h } } },
                { $count: 'n' },
              ],
              dailyRev: [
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
              ],
            },
          },
        ]),
        Certificate.aggregate([
          {
            $facet: {
              valid: [{ $match: { status: 'Valid' } }, { $count: 'n' }],
              free: [{ $match: { type: 'Complimentary' } }, { $count: 'n' }],
            },
          },
        ]),
        Settings.getGlobal(),
        AuditLog.find({
          action: { $in: ['ADMIN_LOCKED_OUT', 'REVOKE_CERTIFICATE', 'REJECT_PAYMENT'] },
        })
          .sort({ createdAt: -1 })
          .limit(5)
          .lean(),
      ]);

      const registeredTotal = userFacet[0]?.total[0]?.n || 0;
      const students = userFacet[0]?.verified[0]?.n || 0;
      const enrollments = enrollmentFacet[0]?.total[0]?.n || 0;
      const phase1Passed = enrollmentFacet[0]?.phase1[0]?.n || 0;
      const phase2Passed = enrollmentFacet[0]?.phase2[0]?.n || 0;
      const completions = enrollmentFacet[0]?.completed[0]?.n || 0;
      const pendingPayments = paymentFacet[0]?.pending[0]?.n || 0;
      const paidCount = paymentFacet[0]?.paid[0]?.count || 0;
      const totalRevenue = paymentFacet[0]?.paid[0]?.total || 0;
      const rejectedPayments24h = paymentFacet[0]?.rejected24h[0]?.n || 0;
      const certifiedCount = certificateFacet[0]?.valid[0]?.n || 0;
      const freeCertificates = certificateFacet[0]?.free[0]?.n || 0;

      const enrollByDay = new Map((enrollmentFacet[0]?.daily || []).map((d) => [d._id, d.count]));
      const revByDay = new Map((paymentFacet[0]?.dailyRev || []).map((d) => [d._id, d.amount]));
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

      const data = {
        stats: {
          students,
          enrollments,
          completions,
          pendingPayments,
          freeCertificates,
          totalRevenue,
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
          smtpConfigured: Boolean(env.smtp?.host && env.smtp?.user && env.smtp?.pass),
          razorpayConfigured: Boolean(env.razorpay?.keyId && env.razorpay?.keySecret),
          autoInspect: settingsDoc?.autoInspect !== false,
          lastBackupAt: listBackups()[0]?.updatedAt || null,
        },
        generatedAt: new Date().toISOString(),
      };
      adminReportCache.set(cacheKey, data, 60000);
      return data;
    });

    return res.json(payload);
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
    const esc = safeCsvCell;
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
    const UNSAFE_CSV_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
    const records = parse(req.file.buffer.toString('utf8'), {
      columns: (header) =>
        header.map((col) => {
          const clean = String(col || '').trim();
          if (UNSAFE_CSV_KEYS.has(clean)) {
            throw Object.assign(new Error(`Disallowed CSV column name: "${clean}"`), { status: 400 });
          }
          return clean;
        }),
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
        [1, 2, 3].forEach((num) => {
          const hUrl = row[`phase${num}YoutubeHindi`];
          const eUrl = row[`phase${num}YoutubeEnglish`];
          if (hUrl && !extractYouTubeVideoId(hUrl)) {
            throw new Error(`Invalid phase${num}YoutubeHindi URL`);
          }
          if (eUrl && !extractYouTubeVideoId(eUrl)) {
            throw new Error(`Invalid phase${num}YoutubeEnglish URL`);
          }
        });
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
router.get('/submissions', async (req, res, next) => {
  try {
    const pageNum = Math.max(1, Number(req.query.page) || 1);
    const limitNum = Math.min(300, Math.max(1, Number(req.query.limit) || 300));
    const [enrollments, total] = await Promise.all([
      Enrollment.find()
        .populate('studentId', 'name email phone college')
        .populate('internshipId', 'title category')
        .sort({ updatedAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Enrollment.countDocuments(),
    ]);

    return res.json({
      enrollments,
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    });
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
        subject: `Phase ${phaseNumber} ${phase.status} — ${enrollment.internshipId.title}`,
        html: renderEmailTemplate({
          badge: `Phase ${phaseNumber}`,
          title: `Phase ${phaseNumber}: ${phase.status}`,
          greeting: `Hi ${enrollment.studentId.name},`,
          intro: `Update for <strong>${escapeHtml(enrollment.internshipId.title)}</strong>.`,
          metaRows: comment ? [{ label: 'Note', value: comment }] : [],
          ctaLabel: 'Open Dashboard →',
          ctaUrl: `${env.frontendUrl.replace(/\/$/, '')}/dashboard`,
        }),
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
    if (utr && String(utr).trim()) {
      const safeUtr = escapeRegex(String(utr).trim());
      filter.utr = { $regex: safeUtr, $options: 'i' };
    }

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
        const q = escapeRegex(String(utr).trim());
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
        ].map((v) => safeCsvCell(v));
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
    // Atomic claim prevents double-approval race conditions (10039/10040)
    const claimed = await Payment.findOneAndUpdate(
      { _id: req.params.id, status: 'Pending' },
      {
        $set: {
          status: 'Verified',
          verifiedBy: req.admin.userId,
          verifiedAt: new Date(),
        },
      },
      { new: true }
    );
    if (!claimed) {
      const existing = await Payment.findById(req.params.id).select('status').lean();
      if (!existing) return res.status(404).json({ error: 'Payment not found.' });
      return res.status(400).json({ error: `Payment is already ${existing.status}.` });
    }

    const payment = await Payment.findById(claimed._id)
      .populate('studentId')
      .populate('internshipId')
      .populate('enrollmentId');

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
      subject: `Payment rejected (UTR: ${payment.utr})`,
      html: renderEmailTemplate({
        badge: 'Action Needed',
        title: 'Payment could not be verified',
        greeting: `Hi ${payment.studentId.name},`,
        intro: `Your submission for <strong>${escapeHtml(payment.internshipId.title)}</strong> was rejected.`,
        metaRows: [
          { label: 'UTR Number', value: payment.utr },
          { label: 'Reason', value: payment.rejectionReason },
        ],
        ctaLabel: 'Resubmit UTR →',
        ctaUrl: `${env.frontendUrl.replace(/\/$/, '')}/dashboard`,
      }),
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
      const q = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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
    // Allow today's date across IST/UTC timezone differences
    const endOfToday = new Date(Date.now() + 24 * 60 * 60 * 1000);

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

const reissueSchema = z.object({
  reasonNote: z.string().max(300).optional().default(''),
});

router.post('/certificates/:id/reissue', validateBody(reissueSchema), async (req, res, next) => {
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
      reasonNote: req.validatedBody.reasonNote || `Reissued from ${oldCert.certificateNumber}`,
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
  signatoryName: z.string().max(80).optional().default(''),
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

router.get('/settings/signature-preview', async (_req, res, next) => {
  try {
    const s = await Settings.getGlobal();
    const candidates = [
      s?.signaturePath ? path.join(uploadsDir, path.basename(s.signaturePath)) : '',
      path.join(uploadsDir, 'admin-signature-scanned.png'),
      path.resolve(__dirname, '../../assets/admin-signature-scanned.png'),
    ].filter(Boolean);
    const sigFile = candidates.find((p) => fs.existsSync(p));
    if (!sigFile) {
      return res.status(404).json({ error: 'No signature image available.' });
    }
    res.setHeader('Cache-Control', 'private, no-store');
    return res.sendFile(sigFile);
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

router.post('/blogs/seed-defaults', async (req, res, next) => {
  try {
    const { BLOG_POSTS } = require('../scripts/seedBlogs');
    let added = 0;
    for (const post of BLOG_POSTS) {
      const exists = await BlogPost.findOne({ slug: post.slug });
      if (!exists) {
        await BlogPost.create({
          ...post,
          isPublished: true,
          publishedAt: new Date(),
        });
        added += 1;
      }
    }
    const total = await BlogPost.countDocuments();
    await logAudit({
      actorId: req.admin.userId,
      action: 'SEED_DEFAULT_BLOGS',
      targetType: 'BlogPost',
      targetId: 'defaults',
      details: { added, total },
      req,
    });
    return res.json({
      message:
        added > 0
          ? `Published ${added} starter SEO blog articles (${total} total).`
          : `All ${BLOG_POSTS.length} starter articles are already present (${total} total).`,
      added,
      total,
    });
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

// --- MAIN ADMIN PASSWORD CHANGE (Current Password + Email OTP) ---
const requestPasswordOtpSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required').max(128),
});

const confirmPasswordChangeSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required').max(128),
  otp: z.string().regex(/^\d{6}$/, 'Enter the 6-digit OTP sent to your admin email'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
});

router.post(
  '/password/request-otp',
  requireMainAdmin,
  otpLimiter,
  validateBody(requestPasswordOtpSchema),
  async (req, res, next) => {
    try {
      const mainAdmin = await Admin.findOne({ role: 'main' });
      if (!mainAdmin) {
        return res.status(404).json({ error: 'Main Admin account not found.' });
      }
      const matches = await bcrypt.compare(
        req.validatedBody.currentPassword,
        mainAdmin.passwordHash
      );
      if (!matches) {
        return res.status(400).json({ error: 'Current password is incorrect.' });
      }
      const targetEmail = String(mainAdmin.email || env.adminEmail || '').trim().toLowerCase();
      if (!targetEmail) {
        return res.status(400).json({
          error: 'No Main Admin email is configured to receive the verification OTP.',
        });
      }

      const otp = generateAdminOtp();
      const otpHash = hashOtp(otp);
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await Admin.updateOne(
        { _id: mainAdmin._id },
        {
          $set: {
            otpCodeHash: otpHash,
            otpExpiresAt: expiresAt,
            otpAttempts: 0,
          },
        }
      );

      const emailResult = await sendEmail({
        to: targetEmail,
        variant: 'admin',
        subject: 'Qorvexa Admin Password Change OTP',
        html: renderEmailTemplate({
          variant: 'admin',
          badge: 'Password Security',
          title: 'Confirm admin password change',
          greeting: `Hi ${mainAdmin.name || 'Main Admin'},`,
          intro:
            'Use the 6-digit verification code below to confirm changing your Qorvexa Main Admin password. This code expires in <strong>10 minutes</strong>.',
          otp,
          note: 'If you did not request this password change, ignore this email and secure your account.',
        }),
      });

      if (!emailResult || emailResult.sent === false || emailResult.failed) {
        return res.status(502).json({
          error: 'Could not send OTP email right now. Please check your email transport settings and try again.',
        });
      }

      await logAudit({
        actorType: 'admin',
        actorId: req.admin.userId,
        action: 'ADMIN_PASSWORD_OTP_REQUESTED',
        targetType: 'Admin',
        targetId: mainAdmin._id,
        details: { emailMasked: maskEmail(targetEmail) },
        req,
      });

      return res.json({
        message: `A 6-digit OTP has been sent to ${maskEmail(targetEmail)}.`,
        emailMasked: maskEmail(targetEmail),
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/password/confirm',
  requireMainAdmin,
  otpLimiter,
  validateBody(confirmPasswordChangeSchema),
  async (req, res, next) => {
    try {
      const { currentPassword, otp, newPassword } = req.validatedBody;
      const mainAdmin = await Admin.findOne({ role: 'main' });
      if (!mainAdmin) {
        return res.status(404).json({ error: 'Main Admin account not found.' });
      }
      if (newPassword === currentPassword) {
        return res.status(400).json({ error: 'New password must be different from your current password.' });
      }
      const matches = await bcrypt.compare(currentPassword, mainAdmin.passwordHash);
      if (!matches) {
        return res.status(400).json({ error: 'Current password is incorrect.' });
      }

      if (!mainAdmin.otpCodeHash || !mainAdmin.otpExpiresAt || mainAdmin.otpExpiresAt.getTime() < Date.now()) {
        return res.status(400).json({ error: 'OTP has expired. Please request a new OTP.' });
      }
      if ((mainAdmin.otpAttempts || 0) >= 5) {
        await Admin.updateOne({ _id: mainAdmin._id }, { $set: { otpCodeHash: null, otpExpiresAt: null } });
        return res.status(429).json({ error: 'Too many invalid OTP attempts. Request a new code.' });
      }

      const otpHash = hashOtp(otp);
      if (!timingSafeEqualStr(otpHash, mainAdmin.otpCodeHash)) {
        const bumped = await Admin.findByIdAndUpdate(
          mainAdmin._id,
          { $inc: { otpAttempts: 1 } },
          { new: true }
        );
        const attempts = bumped ? bumped.otpAttempts || 0 : (mainAdmin.otpAttempts || 0) + 1;
        if (attempts >= 5) {
          await Admin.updateOne({ _id: mainAdmin._id }, { $set: { otpCodeHash: null, otpExpiresAt: null } });
          return res.status(429).json({ error: 'OTP locked after 5 failed attempts. Request a new code.' });
        }
        return res.status(400).json({ error: `Invalid OTP code. (${Math.max(0, 5 - attempts)} attempt(s) left)` });
      }

      const newHash = await bcrypt.hash(newPassword, 12);
      const updated = await Admin.findOneAndUpdate(
        {
          _id: mainAdmin._id,
          otpCodeHash: otpHash,
          otpExpiresAt: { $gt: new Date() },
        },
        {
          $set: {
            passwordHash: newHash,
            otpCodeHash: null,
            otpExpiresAt: null,
            otpAttempts: 0,
            failedLoginAttempts: 0,
            lockUntil: null,
          },
          $inc: { tokenVersion: 1, coAdminTokenVersion: 1 },
        },
        { new: true }
      );

      if (!updated) {
        return res.status(400).json({ error: 'OTP has already been used or expired.' });
      }

      // Keep current Main Admin signed in with the new tokenVersion while revoking all other sessions
      setAdminCookie(
        res,
        updated._id.toString(),
        updated.tokenVersion || 0,
        'main',
        updated.email || ''
      );

      await logAudit({
        actorType: 'admin',
        actorId: req.admin.userId,
        action: 'ADMIN_PASSWORD_CHANGED',
        targetType: 'Admin',
        targetId: updated._id,
        details: { revokedOtherSessions: true },
        req,
      });

      const notifyEmail = String(updated.email || env.adminEmail || '').trim().toLowerCase();
      if (notifyEmail) {
        sendEmail({
          to: notifyEmail,
          variant: 'admin',
          subject: 'Security Notice: Qorvexa Admin Password Changed',
          html: renderEmailTemplate({
            variant: 'admin',
            badge: 'Security Notice',
            title: 'Your admin password was updated',
            greeting: `Hi ${updated.name || 'Main Admin'},`,
            intro:
              'Your Qorvexa Main Admin password was successfully changed and all other active admin & co-admin sessions were signed out.',
            note: 'If you did not make this change, reset your password via server seed immediately.',
          }),
        }).catch(() => {});
      }

      return res.json({
        message: 'Admin password updated! All other admin sessions have been signed out.',
      });
    } catch (err) {
      return next(err);
    }
  }
);

// --- REAL STUDENT TESTIMONIALS & CASE STUDIES ---
function isSafeHttpUrl(raw) {
  if (!raw) return true;
  try {
    const parsed = new URL(String(raw).trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const testimonialSchema = z.object({
  studentName: z.string().min(2, 'Student name is required').max(80),
  roleOrCollege: z.string().max(100).optional().default(''),
  trackTitle: z.string().min(2, 'Internship track is required').max(120),
  quote: z.string().min(10, 'Quote must be at least 10 characters').max(450),
  caseStudySummary: z.string().max(360).optional().default(''),
  projectUrl: z
    .string()
    .max(300)
    .optional()
    .default('')
    .refine(isSafeHttpUrl, 'Project URL must start with https:// or http://'),
  certificateCode: z.string().max(40).optional().default(''),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  displayOrder: z.coerce.number().int().min(0).max(999).default(0),
  isPublished: z.boolean().default(true),
});

router.get('/testimonials', async (_req, res, next) => {
  try {
    const testimonials = await Testimonial.find().sort({ displayOrder: 1, createdAt: -1 }).lean();
    return res.json({ testimonials });
  } catch (err) {
    return next(err);
  }
});

router.post('/testimonials', validateBody(testimonialSchema), async (req, res, next) => {
  try {
    const doc = await Testimonial.create(req.validatedBody);
    await logAudit({
      actorId: req.admin.userId,
      action: 'CREATE_TESTIMONIAL',
      targetType: 'Testimonial',
      targetId: doc._id,
      details: { studentName: doc.studentName, trackTitle: doc.trackTitle },
      req,
    });
    return res.status(201).json({ message: 'Testimonial saved.', testimonial: doc });
  } catch (err) {
    return next(err);
  }
});

router.put('/testimonials/:id', validateBody(testimonialSchema), async (req, res, next) => {
  try {
    const doc = await Testimonial.findByIdAndUpdate(req.params.id, req.validatedBody, {
      new: true,
      runValidators: true,
    });
    if (!doc) return res.status(404).json({ error: 'Testimonial not found.' });
    await logAudit({
      actorId: req.admin.userId,
      action: 'UPDATE_TESTIMONIAL',
      targetType: 'Testimonial',
      targetId: doc._id,
      details: { studentName: doc.studentName, isPublished: doc.isPublished },
      req,
    });
    return res.json({ message: 'Testimonial updated.', testimonial: doc });
  } catch (err) {
    return next(err);
  }
});

router.delete('/testimonials/:id', async (req, res, next) => {
  try {
    const doc = await Testimonial.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Testimonial not found.' });
    await logAudit({
      actorId: req.admin.userId,
      action: 'DELETE_TESTIMONIAL',
      targetType: 'Testimonial',
      targetId: doc._id,
      details: { studentName: doc.studentName },
      req,
    });
    return res.json({ message: 'Testimonial deleted.' });
  } catch (err) {
    return next(err);
  }
});

router.get('/db-guards/stats', (_req, res) => {
  return res.json({
    ...getDbGuardStats(),
    emailQueue: getEmailQueueStats(),
  });
});

// --- AUDIT LOGS ---
router.get('/audit-logs/export', async (_req, res, next) => {
  try {
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(1000).lean();
    const esc = safeCsvCell;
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
    const students = await User.find({ isEmailVerified: true, emailOptOut: { $ne: true } }).select('email name').lean();
    const unsubUrl = `${env.frontendUrl.replace(/\/$/, '')}/data-deletion`;
    let queuedCount = 0;
    for (const st of students) {
      const ok = enqueueEmail({
        to: st.email,
        subject,
        html: renderEmailTemplate({
          badge: 'Announcement',
          title: subject,
          greeting: `Hi ${st.name},`,
          intro: escapeHtml(message).replace(/\n/g, '<br/>'),
          ctaLabel: 'Open Qorvexa →',
          ctaUrl: env.frontendUrl.replace(/\/$/, ''),
          note: `Don't want announcement emails? <a href="${escapeHtml(unsubUrl)}" style="color:#0284c7;">Unsubscribe / manage preferences</a>.`,
        }),
      });
      if (ok) queuedCount += 1;
    }
    await logAudit({
      actorId: req.admin.userId,
      action: 'ADMIN_BROADCAST',
      targetType: 'User',
      details: { subject, totalRecipients: students.length, queuedCount, mode: 'async_queue' },
      req,
    });
    return res.status(202).json({
      message: `Broadcast queued for ${queuedCount} of ${students.length} verified student(s). Emails are sending in the background.`,
      totalRecipients: students.length,
      queuedCount,
      sentCount: queuedCount,
    });
  } catch (err) {
    return next(err);
  }
});

// --- PRINTABLE QR POSTER ---
router.get('/poster-qr', async (req, res, next) => {
  try {
    const rawUrl = String(req.query.url || env.frontendUrl || 'http://localhost:3000').trim();
    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return res.status(400).json({ error: 'Invalid URL for QR code.' });
    }
    if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') || rawUrl.length > 500) {
      return res.status(400).json({ error: 'Only http/https URLs up to 500 chars are allowed.' });
    }
    const targetUrl = parsed.toString();
    const dataUrl = await QRCode.toDataURL(targetUrl, {
      width: 320,
      margin: 2,
      color: { dark: '#0e2a33', light: '#ffffff' },
    });
    const [settings, totalInternships] = await Promise.all([
      Settings.getGlobal(),
      Internship.countDocuments({ isActive: true }),
    ]);
    return res.json({
      qrDataUrl: dataUrl,
      targetUrl,
      siteTitle: settings.siteTitle || 'Qorvexa',
      feeInr: settings.feeInr ?? 59,
      totalInternships,
      totalCategories: Internship.CATEGORIES.length,
    });
  } catch (err) {
    return next(err);
  }
});

// --- FESTIVAL DISCOUNT PORTAL (GLOBAL FOR ALL INTERNSHIPS) ---
const festivalDiscountSchema = z
  .object({
    festivalDiscountEnabled: z.boolean(),
    festivalName: z.string().trim().max(80).optional().default(''),
    festivalDiscountType: z.enum(['percent', 'flat']),
    festivalDiscountValue: z.coerce.number().min(0).max(100000),
    festivalStartsAt: z.string().optional().nullable().default(null),
    festivalEndsAt: z.string().optional().nullable().default(null),
  })
  .superRefine((data, ctx) => {
    if (data.festivalDiscountType === 'percent' && data.festivalDiscountValue > 99) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['festivalDiscountValue'],
        message: 'Percentage discount cannot exceed 99%.',
      });
    }
    if (data.festivalDiscountEnabled && data.festivalDiscountValue <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['festivalDiscountValue'],
        message: 'Enter a discount value greater than 0 when enabling the offer.',
      });
    }
    if (data.festivalStartsAt && data.festivalEndsAt) {
      const s = new Date(data.festivalStartsAt);
      const e = new Date(data.festivalEndsAt);
      if (!Number.isNaN(s.getTime()) && !Number.isNaN(e.getTime()) && e < s) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['festivalEndsAt'],
          message: 'End date must be on or after the start date.',
        });
      }
    }
  });

router.get('/discount', async (_req, res, next) => {
  try {
    const [settings, totalInternships] = await Promise.all([
      Settings.getGlobal(),
      Internship.countDocuments({ isActive: true }),
    ]);
    const preview = calculateDiscountedFee(settings.feeInr ?? 59, settings);
    return res.json({
      discount: {
        festivalDiscountEnabled: Boolean(settings.festivalDiscountEnabled),
        festivalName: settings.festivalName || '',
        festivalDiscountType: settings.festivalDiscountType || 'percent',
        festivalDiscountValue: Number(settings.festivalDiscountValue) || 0,
        festivalStartsAt: settings.festivalStartsAt ? settings.festivalStartsAt.toISOString() : '',
        festivalEndsAt: settings.festivalEndsAt ? settings.festivalEndsAt.toISOString() : '',
      },
      preview,
      baseFeeInr: settings.feeInr ?? 59,
      totalInternships,
    });
  } catch (err) {
    return next(err);
  }
});

router.put('/discount', validateBody(festivalDiscountSchema), async (req, res, next) => {
  try {
    const d = req.validatedBody;
    const settings = await Settings.getGlobal();

    let startsAt = null;
    if (d.festivalStartsAt && String(d.festivalStartsAt).trim()) {
      const parsed = new Date(d.festivalStartsAt);
      if (Number.isNaN(parsed.getTime())) {
        return res.status(400).json({ error: 'Invalid start date.' });
      }
      startsAt = parsed;
    }

    let endsAt = null;
    if (d.festivalEndsAt && String(d.festivalEndsAt).trim()) {
      const rawEnd = String(d.festivalEndsAt).trim();
      const parsed = new Date(rawEnd.length === 10 ? `${rawEnd}T23:59:59.999Z` : rawEnd);
      if (Number.isNaN(parsed.getTime())) {
        return res.status(400).json({ error: 'Invalid end date.' });
      }
      endsAt = parsed;
    }

    settings.festivalDiscountEnabled = Boolean(d.festivalDiscountEnabled);
    settings.festivalName = d.festivalName || '';
    settings.festivalDiscountType = d.festivalDiscountType;
    settings.festivalDiscountValue = Number(d.festivalDiscountValue) || 0;
    settings.festivalStartsAt = startsAt;
    settings.festivalEndsAt = endsAt;
    await settings.save();

    const preview = calculateDiscountedFee(settings.feeInr ?? 59, settings);

    await logAudit({
      actorId: req.admin.userId,
      action: 'UPDATE_FESTIVAL_DISCOUNT',
      targetType: 'Settings',
      targetId: 'global',
      details: {
        enabled: settings.festivalDiscountEnabled,
        festivalName: settings.festivalName,
        type: settings.festivalDiscountType,
        value: settings.festivalDiscountValue,
        status: preview.status,
        baseFee: preview.baseFee,
        finalFee: preview.finalFee,
      },
      req,
    });

    return res.json({
      message: preview.active
        ? `Festival discount "${preview.festivalName}" (${preview.label}) is now LIVE across all internships!`
        : preview.status === 'scheduled'
        ? `Festival discount "${preview.festivalName}" scheduled and will activate automatically.`
        : 'Festival discount settings saved (currently inactive).',
      preview,
      discount: {
        festivalDiscountEnabled: Boolean(settings.festivalDiscountEnabled),
        festivalName: settings.festivalName || '',
        festivalDiscountType: settings.festivalDiscountType || 'percent',
        festivalDiscountValue: Number(settings.festivalDiscountValue) || 0,
        festivalStartsAt: settings.festivalStartsAt ? settings.festivalStartsAt.toISOString() : '',
        festivalEndsAt: settings.festivalEndsAt ? settings.festivalEndsAt.toISOString() : '',
      },
    });
  } catch (err) {
    return next(err);
  }
});

// --- EMAIL DELIVERY LOGS ---
router.get('/email-logs', async (req, res, next) => {
  try {
    const statusFilter = String(req.query.status || '').trim();
    const filter = {};
    if (['sent', 'failed', 'dev'].includes(statusFilter)) {
      filter.status = statusFilter;
    }
    const [logs, sentCount, failedCount, devCount] = await Promise.all([
      EmailLog.find(filter).sort({ createdAt: -1 }).limit(150).lean(),
      EmailLog.countDocuments({ status: 'sent' }),
      EmailLog.countDocuments({ status: 'failed' }),
      EmailLog.countDocuments({ status: 'dev' }),
    ]);
    return res.json({
      logs,
      stats: { sent: sentCount, failed: failedCount, dev: devCount, total: sentCount + failedCount + devCount },
    });
  } catch (err) {
    return next(err);
  }
});

// --- API METRICS & P95 LATENCY ---
router.get('/metrics', async (_req, res) => {
  return res.json({
    latency: getLatencyMetrics(),
    circuitBreakers: [githubBreaker.status()],
    memoryMb: Number((process.memoryUsage().rss / (1024 * 1024)).toFixed(1)),
  });
});

// --- BACKUPS ---
router.get('/backups', async (_req, res, next) => {
  try {
    return res.json({ backups: listBackups() });
  } catch (err) {
    return next(err);
  }
});

router.post('/backups/run', requireMainAdmin, async (req, res, next) => {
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

router.get('/backups/:filename', requireMainAdmin, async (req, res, next) => {
  try {
    const filePath = getBackupFilePath(req.params.filename);
    if (!filePath) return res.status(404).json({ error: 'Backup file not found.' });
    return res.download(filePath);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
