const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const env = require('../config/env');
const User = require('../models/User');
const Notification = require('../models/Notification');
const jwt = require('jsonwebtoken');
const { verifyStudent, setStudentCookie, timingSafeEqualStr } = require('../middleware/auth');
const { authLimiter, otpLimiter } = require('../middleware/rateLimit');
const { validateBody } = require('../middleware/validate');
const { sendEmail, escapeHtml, renderEmailTemplate } = require('../services/email');
const { awardDailyLoginCoin } = require('../utils/coins');

const router = express.Router();

function hashToken(val) {
  return crypto.createHash('sha256').update(String(val)).digest('hex');
}

function generateOtp() {
  return String(crypto.randomInt(100000, 999999));
}

const SEQUENTIAL_FAKE_PHONES = new Set([
  '1234567890',
  '0123456789',
  '9876543210',
  '8765432109',
  '7654321098',
  '6543210987',
  '6789012345',
  '7890123456',
  '8901234567',
]);

function validateOptionalIndianPhone(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return { ok: true, normalized: '' };
  const compact = trimmed.replace(/[\s()-]/g, '');
  const match = compact.match(/^(?:\+91|91)?([6-9]\d{9})$/);
  if (!match) {
    return {
      ok: false,
      error: 'Enter a valid 10-digit Indian mobile number starting with 6–9 (optional +91), or leave blank.',
    };
  }
  const digits = match[1];
  if (/^(\d)\1{9}$/.test(digits)) {
    return { ok: false, error: 'Please enter a real mobile number (all identical digits rejected).' };
  }
  if (SEQUENTIAL_FAKE_PHONES.has(digits)) {
    return { ok: false, error: 'Please enter a real mobile number (sequential pattern rejected).' };
  }
  if (/^(\d{2})\1{4}$/.test(digits) || /^(\d{5})\1$/.test(digits)) {
    return { ok: false, error: 'Please enter a real mobile number (repeating pattern rejected).' };
  }
  return { ok: true, normalized: digits };
}

const optionalPhoneField = z
  .string()
  .max(20)
  .optional()
  .default('')
  .transform((val, ctx) => {
    const res = validateOptionalIndianPhone(val);
    if (!res.ok) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: res.error });
      return z.NEVER;
    }
    return res.normalized;
  });

const registerSchema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters').max(100),
    email: z.string().email('Valid email is required'),
    phone: optionalPhoneField,
    age: z.coerce
      .number()
      .int('Age must be a whole number')
      .min(13, 'Minimum age is 13 years')
      .max(100, 'Please enter a valid age'),
    college: z.string().min(2, 'College/Institution name is required').max(150),
    password: z.string().min(8, 'Password must be at least 8 characters').max(100),
    referralCode: z.string().max(32).optional().default(''),
    acceptTerms: z.literal(true, {
      errorMap: () => ({ message: 'You must accept the Terms of Service & Privacy Policy.' }),
    }),
    acceptDataConsent: z.literal(true, {
      errorMap: () => ({ message: 'You must consent to encrypted data processing to create an account.' }),
    }),
    guardianConsent: z.boolean().optional().default(false),
  })
  .superRefine((data, ctx) => {
    if (data.age < 18 && !data.guardianConsent) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['guardianConsent'],
        message: 'Parent/Guardian consent is required for users under 18 years old.',
      });
    }
  });

function generateReferralCode() {
  return `QRX-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

router.post('/register', authLimiter, validateBody(registerSchema), async (req, res, next) => {
  try {
    const {
      name,
      email,
      phone,
      age,
      college,
      password,
      referralCode,
      guardianConsent,
    } = req.validatedBody;
    const normalizedEmail = email.toLowerCase().trim();

    let existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({
        error: 'An account with this email already exists. Please log in, verify your OTP, or use Forgot Password.',
      });
    }

    let referrer = null;
    if (referralCode && referralCode.trim()) {
      referrer = await User.findOne({
        referralCode: referralCode.trim().toUpperCase(),
        isEmailVerified: true,
      }).select('_id');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const otp = generateOtp();
    const otpCodeHash = hashToken(otp);
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

    const consentNow = new Date();
    existing = await User.create({
      name,
      email: normalizedEmail,
      phone,
      age,
      guardianConsent: age < 18 ? Boolean(guardianConsent) : false,
      termsAcceptedAt: consentNow,
      privacyAcceptedAt: consentNow,
      dataProcessingConsentAt: consentNow,
      consentVersion: '2026-12',
      college,
      passwordHash,
      isEmailVerified: false,
      otpCodeHash,
      otpExpiresAt,
      otpAttempts: 0,
      referralCode: generateReferralCode(),
      referredBy: referrer ? referrer._id : null,
    });

    const emailResult = await sendEmail({
      to: normalizedEmail,
      subject: `Verify your Qorvexa email — ${otp}`,
      html: renderEmailTemplate({
        badge: 'Email Verification',
        title: 'Verify your account',
        greeting: `Hi ${name},`,
        intro: 'Use this code to activate your Qorvexa student account:',
        otpCode: otp,
        note: 'Expires in <strong>10 minutes</strong>. Ignore if you didn’t sign up.',
      }),
    });

    if (emailResult.smtpConfigured && !emailResult.sent) {
      // Remove freshly created user so failed SMTP never leaves a stuck unverified record
      await User.deleteOne({ _id: existing._id }).catch(() => {});
      return res.status(502).json({
        error: 'Could not send verification OTP email. Please check your Gmail SMTP App Password in .env and restart the server.',
      });
    }

    const response = {
      message: 'Registration successful. Please verify the 6-digit OTP sent to your email.',
      email: normalizedEmail,
    };
    if (!emailResult.smtpConfigured && env.nodeEnv !== 'production') {
      response.devOtp = otp;
      response.devOtpNotice = 'SMTP is not configured in .env. Use this development OTP to verify.';
      console.log(`[DEV OTP] ${normalizedEmail} => ${otp}`);
    }

    return res.status(201).json(response);
  } catch (err) {
    return next(err);
  }
});

const verifyOtpSchema = z.object({
  email: z.string().email(),
  otp: z.string().regex(/^\d{6}$/, 'OTP must be a 6-digit code'),
});

router.post('/verify-otp', otpLimiter, validateBody(verifyOtpSchema), async (req, res, next) => {
  try {
    const { email, otp } = req.validatedBody;
    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired OTP code.' });
    }
    if (user.isEmailVerified) {
      // Never issue a cookie for an already-verified email on verify-otp
      return res.status(409).json({ error: 'Email is already verified. Please log in with your password.' });
    }
    if (!user.otpCodeHash || !user.otpExpiresAt || user.otpExpiresAt.getTime() < Date.now()) {
      return res.status(400).json({ error: 'OTP has expired. Please request a new OTP.' });
    }
    if ((user.otpAttempts || 0) >= 5) {
      await User.updateOne(
        { _id: user._id },
        { $set: { otpCodeHash: null, otpExpiresAt: null } }
      );
      return res.status(429).json({ error: 'Too many invalid OTP attempts. Please request a new OTP.' });
    }

    const otpHash = hashToken(otp);
    if (!timingSafeEqualStr(otpHash, user.otpCodeHash)) {
      const bumped = await User.findByIdAndUpdate(
        user._id,
        { $inc: { otpAttempts: 1 } },
        { new: true }
      );
      if (bumped && bumped.otpAttempts >= 5) {
        await User.updateOne(
          { _id: user._id },
          { $set: { otpCodeHash: null, otpExpiresAt: null } }
        );
        return res.status(429).json({ error: 'OTP locked after 5 failed attempts. Please request a new OTP.' });
      }
      return res.status(400).json({ error: 'Invalid OTP code.' });
    }

    // Atomic single-use OTP claim prevents double-use race conditions
    const verified = await User.findOneAndUpdate(
      {
        _id: user._id,
        isEmailVerified: false,
        otpCodeHash: otpHash,
        otpExpiresAt: { $gt: new Date() },
      },
      {
        $set: {
          isEmailVerified: true,
          otpCodeHash: null,
          otpExpiresAt: null,
          otpAttempts: 0,
        },
      },
      { new: true }
    );
    if (!verified) {
      return res.status(400).json({ error: 'OTP has already been used or expired.' });
    }

    if (verified.referredBy && String(verified.referredBy) !== String(verified._id)) {
      await User.findByIdAndUpdate(verified.referredBy, { $inc: { referralCount: 1 } });
    }

    setStudentCookie(res, verified._id.toString(), verified.tokenVersion || 0);
    return res.json({
      message: 'Email verified successfully.',
      user: {
        id: verified._id,
        name: verified.name,
        email: verified.email,
        phone: verified.phone,
        college: verified.college,
      },
    });
  } catch (err) {
    return next(err);
  }
});

const resendOtpSchema = z.object({
  email: z.string().email(),
});

router.post('/resend-otp', otpLimiter, validateBody(resendOtpSchema), async (req, res, next) => {
  try {
    const normalizedEmail = req.validatedBody.email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });
    const resBody = {
      message: 'If that account exists and is not yet verified, a new OTP has been sent.',
    };

    if (user && !user.isEmailVerified) {
      // 60s cooldown prevents rapid resends from resetting attempt counters
      const remainingMs = user.otpExpiresAt ? user.otpExpiresAt.getTime() - Date.now() : 0;
      if (remainingMs > 9 * 60 * 1000) {
        return res.json(resBody);
      }
      const otp = generateOtp();
      user.otpCodeHash = hashToken(otp);
      user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
      // Do not reset otpAttempts below 5 if code was already locked; allow at most 1 fresh cycle after expiry
      if (remainingMs <= 0) {
        user.otpAttempts = 0;
      }
      await user.save();

      const emailResult = await sendEmail({
        to: normalizedEmail,
        subject: `New Qorvexa OTP — ${otp}`,
        html: renderEmailTemplate({
          badge: 'New OTP',
          title: 'Your fresh verification code',
          intro: 'Enter this 6-digit code to finish verifying your email:',
          otpCode: otp,
          note: 'Expires in <strong>10 minutes</strong>. Older codes no longer work.',
        }),
      });

      if (emailResult.smtpConfigured && !emailResult.sent) {
        return res.status(502).json({
          error: 'Could not resend OTP email. Please check your Gmail SMTP App Password in .env.',
        });
      }

      if (!emailResult.smtpConfigured && env.nodeEnv !== 'production') {
        resBody.devOtp = otp;
        resBody.devOtpNotice = 'SMTP is not configured in .env. Use this development OTP to verify.';
        console.log(`[DEV OTP RESEND] ${normalizedEmail} => ${otp}`);
      }
    }
    return res.json(resBody);
  } catch (err) {
    return next(err);
  }
});

const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

router.post('/login', authLimiter, validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.validatedBody;
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (!user.isEmailVerified) {
      return res.status(403).json({
        error: 'Please verify your email OTP before logging in.',
        requiresVerification: true,
        email: user.email,
      });
    }

    await awardDailyLoginCoin(user);
    setStudentCookie(res, user._id.toString(), user.tokenVersion || 0);
    return res.json({
      message: 'Logged in successfully.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        college: user.college,
        coins: user.coins || 0,
        loginStreak: user.loginStreak || 0,
        freeRewardUnlocked: Boolean(user.freeRewardUnlocked),
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', async (req, res) => {
  try {
    const token = req.cookies?.qorvexa_student_token;
    if (token) {
      const payload = jwt.verify(token, env.jwtStudentSecret, { algorithms: ['HS256'] });
      if (payload?.id) {
        await User.findByIdAndUpdate(payload.id, { $inc: { tokenVersion: 1 } });
      }
    }
  } catch {
    // ignore expired/invalid token during logout
  }
  res.clearCookie('qorvexa_student_token', { path: '/' });
  return res.json({ message: 'Logged out successfully.' });
});

router.get('/me', verifyStudent, async (req, res, next) => {
  try {
    const unreadNotifications = await Notification.countDocuments({
      userId: req.user._id,
      isRead: false,
    });
    return res.json({ user: req.user, unreadNotifications });
  } catch (err) {
    return next(err);
  }
});

const profileSchema = z.object({
  name: z.string().min(2).max(100),
  phone: optionalPhoneField,
  college: z.string().min(2).max(150),
});

router.put('/profile', verifyStudent, validateBody(profileSchema), async (req, res, next) => {
  try {
    const { name, phone, college } = req.validatedBody;
    req.user.name = name;
    req.user.phone = phone;
    req.user.college = college;
    await req.user.save();
    return res.json({ message: 'Profile updated successfully.', user: req.user });
  } catch (err) {
    return next(err);
  }
});

const forgotSchema = z.object({
  email: z.string().email(),
});

router.post('/forgot-password', authLimiter, validateBody(forgotSchema), async (req, res, next) => {
  try {
    const normalizedEmail = req.validatedBody.email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });
    const rawToken = crypto.randomBytes(24).toString('hex');
    const hashed = hashToken(rawToken);
    const resBody = {
      message: 'If an account exists for that email, a password reset link has been sent.',
    };
    if (user) {
      user.resetTokenHash = hashed;
      user.resetTokenExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
      await user.save();

      const primaryFrontendUrl = String(env.frontendUrl || '')
        .split(',')[0]
        .trim()
        .replace(/\/+$/, '');
      const resetUrl = `${primaryFrontendUrl}/reset-password?token=${rawToken}&email=${encodeURIComponent(
        normalizedEmail
      )}`;
      const emailResult = await sendEmail({
        to: normalizedEmail,
        subject: 'Reset your Qorvexa password',
        html: renderEmailTemplate({
          badge: 'Password Reset',
          title: 'Reset your password',
          greeting: `Hi ${user.name || 'there'},`,
          intro: 'Tap the button below to choose a new password.',
          ctaLabel: 'Reset Password →',
          ctaUrl: resetUrl,
          note: `Link expires in <strong>30 minutes</strong>. Or paste:<br/><span style="word-break:break-all;color:#475569;">${escapeHtml(resetUrl)}</span>`,
        }),
      });
      if (emailResult.smtpConfigured && !emailResult.sent) {
        return res.status(502).json({
          error:
            'Could not send password reset email right now. Please verify SMTP settings in the server environment (or check Email Logs in Admin).',
        });
      }
      if (!emailResult.smtpConfigured && env.nodeEnv !== 'production') {
        resBody.devResetUrl = resetUrl;
        console.log(`[DEV RESET LINK] ${normalizedEmail} => ${resetUrl}`);
      }
    }
    return res.json(resBody);
  } catch (err) {
    return next(err);
  }
});

const resetSchema = z.object({
  email: z.string().email(),
  token: z.string().trim().min(10),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
});

router.post('/reset-password', authLimiter, validateBody(resetSchema), async (req, res, next) => {
  try {
    const { email, token, password } = req.validatedBody;
    const normalizedEmail = email.toLowerCase().trim();
    const tokenHash = hashToken(token.trim());
    const user = await User.findOne({ email: normalizedEmail });
    if (
      !user ||
      !user.resetTokenHash ||
      !user.resetTokenExpiresAt ||
      user.resetTokenExpiresAt.getTime() < Date.now() ||
      !timingSafeEqualStr(tokenHash, user.resetTokenHash)
    ) {
      return res.status(400).json({ error: 'Invalid or expired password reset token.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    // Atomic single-use reset token claim + session invalidation
    const updated = await User.findOneAndUpdate(
      {
        _id: user._id,
        resetTokenHash: tokenHash,
        resetTokenExpiresAt: { $gt: new Date() },
      },
      {
        $set: {
          passwordHash,
          resetTokenHash: null,
          resetTokenExpiresAt: null,
        },
        $inc: { tokenVersion: 1 },
      },
      { new: true }
    );
    if (!updated) {
      return res.status(400).json({ error: 'Invalid or expired password reset token.' });
    }

    return res.json({ message: 'Password reset successful. You can now log in.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
