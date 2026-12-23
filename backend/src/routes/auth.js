const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const env = require('../config/env');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { verifyStudent } = require('../middleware/auth');
const { authLimiter, otpLimiter } = require('../middleware/rateLimit');
const { validateBody } = require('../middleware/validate');
const { sendEmail } = require('../services/email');
const { awardDailyLoginCoin } = require('../utils/coins');

const router = express.Router();

function hashToken(val) {
  return crypto.createHash('sha256').update(String(val)).digest('hex');
}

function generateOtp() {
  return String(crypto.randomInt(100000, 999999));
}

function setStudentCookie(res, userId) {
  const token = jwt.sign({ id: userId, role: 'student' }, env.jwtStudentSecret, {
    expiresIn: env.jwtExpiresIn,
  });
  res.cookie('qorvexa_student_token', token, {
    httpOnly: true,
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
    secure: env.nodeEnv === 'production',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Valid email is required'),
  phone: z.string().min(10, 'Phone number must be at least 10 digits').max(20),
  college: z.string().min(2, 'College/Institution name is required').max(150),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  referralCode: z.string().max(32).optional().default(''),
});

function generateReferralCode() {
  return `QRX-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

router.post('/register', authLimiter, validateBody(registerSchema), async (req, res, next) => {
  try {
    const { name, email, phone, college, password, referralCode } = req.validatedBody;
    const normalizedEmail = email.toLowerCase().trim();

    let existing = await User.findOne({ email: normalizedEmail });
    if (existing && existing.isEmailVerified) {
      return res.status(409).json({ error: 'An account with this email already exists. Please log in.' });
    }

    let referrer = null;
    if (referralCode && referralCode.trim()) {
      referrer = await User.findOne({
        referralCode: referralCode.trim().toUpperCase(),
        isEmailVerified: true,
      }).select('_id');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const otp = generateOtp();
    const otpCodeHash = hashToken(otp);
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

    if (existing) {
      existing.name = name;
      existing.phone = phone;
      existing.college = college;
      existing.passwordHash = passwordHash;
      existing.otpCodeHash = otpCodeHash;
      existing.otpExpiresAt = otpExpiresAt;
      existing.otpAttempts = 0;
      if (!existing.referralCode) existing.referralCode = generateReferralCode();
      if (referrer && !existing.referredBy) existing.referredBy = referrer._id;
      await existing.save();
    } else {
      existing = await User.create({
        name,
        email: normalizedEmail,
        phone,
        college,
        passwordHash,
        isEmailVerified: false,
        otpCodeHash,
        otpExpiresAt,
        otpAttempts: 0,
        referralCode: generateReferralCode(),
        referredBy: referrer ? referrer._id : null,
      });
    }

    const emailResult = await sendEmail({
      to: normalizedEmail,
      subject: 'Qorvexa Internships - Verify Your Email OTP',
      html: `
        <p>Hello ${name},</p>
        <p>Your email verification OTP for Qorvexa Internships is:</p>
        <h2 style="letter-spacing:4px;">${otp}</h2>
        <p>This code expires in 10 minutes.</p>
      `,
    });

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
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(404).json({ error: 'Account not found.' });
    }
    if (user.isEmailVerified) {
      setStudentCookie(res, user._id.toString());
      return res.json({ message: 'Email already verified.', user: { id: user._id, name: user.name, email: user.email } });
    }
    if (!user.otpCodeHash || !user.otpExpiresAt || user.otpExpiresAt.getTime() < Date.now()) {
      return res.status(400).json({ error: 'OTP has expired. Please request a new OTP.' });
    }
    if (user.otpAttempts >= 5) {
      return res.status(429).json({ error: 'Too many invalid OTP attempts. Please resend a new OTP.' });
    }
    if (hashToken(otp) !== user.otpCodeHash) {
      user.otpAttempts += 1;
      await user.save();
      return res.status(400).json({ error: 'Invalid OTP code.' });
    }

    user.isEmailVerified = true;
    user.otpCodeHash = null;
    user.otpExpiresAt = null;
    user.otpAttempts = 0;
    await user.save();

    if (user.referredBy) {
      await User.findByIdAndUpdate(user.referredBy, { $inc: { referralCount: 1 } });
    }

    setStudentCookie(res, user._id.toString());
    return res.json({
      message: 'Email verified successfully.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        college: user.college,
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
      const otp = generateOtp();
      user.otpCodeHash = hashToken(otp);
      user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
      user.otpAttempts = 0;
      await user.save();

      const emailResult = await sendEmail({
        to: normalizedEmail,
        subject: 'Qorvexa Internships - New Verification OTP',
        html: `<p>Your new OTP is: <strong>${otp}</strong> (valid for 10 minutes).</p>`,
      });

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
    setStudentCookie(res, user._id.toString());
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

router.post('/logout', (_req, res) => {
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
  phone: z.string().min(10).max(20),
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
    if (user) {
      const rawToken = crypto.randomBytes(24).toString('hex');
      user.resetTokenHash = hashToken(rawToken);
      user.resetTokenExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
      await user.save();

      const resetUrl = `${env.frontendUrl.replace(/\/$/, '')}/reset-password?token=${rawToken}&email=${encodeURIComponent(
        normalizedEmail
      )}`;
      const emailResult = await sendEmail({
        to: normalizedEmail,
        subject: 'Qorvexa Internships - Password Reset',
        html: `<p>Click the link below to reset your password (valid for 30 minutes):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
      });
      if (!emailResult.smtpConfigured && env.nodeEnv !== 'production') {
        console.log(`[DEV RESET LINK] ${normalizedEmail} => ${resetUrl}`);
      }
    }
    return res.json({
      message: 'If an account exists for that email, a password reset link has been sent.',
    });
  } catch (err) {
    return next(err);
  }
});

const resetSchema = z.object({
  email: z.string().email(),
  token: z.string().min(10),
  password: z.string().min(6).max(100),
});

router.post('/reset-password', authLimiter, validateBody(resetSchema), async (req, res, next) => {
  try {
    const { email, token, password } = req.validatedBody;
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (
      !user ||
      !user.resetTokenHash ||
      !user.resetTokenExpiresAt ||
      user.resetTokenExpiresAt.getTime() < Date.now() ||
      hashToken(token) !== user.resetTokenHash
    ) {
      return res.status(400).json({ error: 'Invalid or expired password reset token.' });
    }

    user.passwordHash = await bcrypt.hash(password, 10);
    user.resetTokenHash = null;
    user.resetTokenExpiresAt = null;
    await user.save();

    return res.json({ message: 'Password reset successful. You can now log in.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
