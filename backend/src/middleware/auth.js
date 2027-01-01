const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const Admin = require('../models/Admin');

function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function setStudentCookie(res, userId, tokenVersion = 0) {
  const token = jwt.sign({ id: userId, role: 'student', tokenVersion }, env.jwtStudentSecret, {
    algorithm: 'HS256',
    expiresIn: env.jwtExpiresIn,
  });
  res.cookie('qorvexa_student_token', token, {
    httpOnly: true,
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
    secure: env.nodeEnv === 'production',
    partitioned: env.nodeEnv === 'production',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

async function verifyStudent(req, res, next) {
  try {
    const token = req.cookies?.qorvexa_student_token;
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }
    const payload = jwt.verify(token, env.jwtStudentSecret, { algorithms: ['HS256'] });
    if (!payload || payload.role !== 'student' || !payload.id) {
      return res.status(403).json({ error: 'Access denied. Student account required.' });
    }
    const user = await User.findById(payload.id).select('-passwordHash -otpCodeHash -resetTokenHash');
    if (!user) {
      return res.status(401).json({ error: 'Account not found. Please log in again.' });
    }
    if ((payload.tokenVersion ?? 0) !== (user.tokenVersion ?? 0)) {
      return res.status(401).json({ error: 'Session invalidated. Please log in again.' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });
  }
}

const ALLOWED_ADMIN_ROLES = new Set(['main', 'co_admin']);

function isAllowedAdminRole(admin) {
  return Boolean(admin && ALLOWED_ADMIN_ROLES.has(admin.role));
}

async function verifyAdmin(req, res, next) {
  try {
    const adminToken = req.cookies?.qorvexa_admin_token;
    const studentToken = req.cookies?.qorvexa_student_token;

    if (!adminToken) {
      if (studentToken) {
        return res.status(403).json({ error: 'Forbidden: Student accounts cannot access admin routes.' });
      }
      return res.status(401).json({ error: 'Admin authentication required.' });
    }

    const payload = jwt.verify(adminToken, env.jwtAdminSecret, { algorithms: ['HS256'] });
    if (!payload || payload.role !== 'admin' || !payload.id) {
      return res.status(403).json({ error: 'Forbidden: Admin privileges required.' });
    }

    const admin = await Admin.findById(payload.id).select(
      '-passwordHash -otpCodeHash -coAdminOtpCodeHash'
    );
    if (!admin) {
      return res.status(401).json({ error: 'Admin account not found.' });
    }
    if (!isAllowedAdminRole(admin)) {
      res.clearCookie('qorvexa_admin_token', { path: '/' });
      return res.status(403).json({ error: 'Forbidden: Unauthorized admin account.' });
    }

    const sessionRole = payload.sessionRole === 'co_admin' ? 'co_admin' : admin.role;
    if (sessionRole === 'co_admin' && admin.role === 'main') {
      const configuredCoEmail = (admin.coAdminEmail || '').trim().toLowerCase();
      if (!configuredCoEmail || (payload.sessionEmail || '').toLowerCase() !== configuredCoEmail) {
        res.clearCookie('qorvexa_admin_token', { path: '/' });
        return res.status(401).json({ error: 'Co-Admin access has been removed or changed. Please log in again.' });
      }
      if ((payload.tokenVersion ?? 0) !== (admin.coAdminTokenVersion ?? 0)) {
        res.clearCookie('qorvexa_admin_token', { path: '/' });
        return res.status(401).json({ error: 'Co-Admin session invalidated. Please log in again.' });
      }
      const adminObj = admin.toObject();
      adminObj._id = admin._id;
      adminObj.role = 'co_admin';
      adminObj.name = admin.coAdminName || 'Co-Admin';
      adminObj.email = configuredCoEmail;
      adminObj.isEmailVerified = Boolean(admin.coAdminVerified);
      adminObj.lastLoginAt = admin.coAdminLastLoginAt;
      req.admin = adminObj;
      return next();
    }

    if ((payload.tokenVersion ?? 0) !== (admin.tokenVersion ?? 0)) {
      return res.status(401).json({ error: 'Admin session invalidated. Please log in again.' });
    }
    req.admin = admin;
    next();
  } catch (err) {
    if (req.cookies?.qorvexa_student_token) {
      return res.status(403).json({ error: 'Forbidden: Student accounts cannot access admin routes.' });
    }
    return res.status(401).json({ error: 'Admin session expired or invalid.' });
  }
}

function requireMainAdmin(req, res, next) {
  if (!req.admin || req.admin.role !== 'main') {
    return res.status(403).json({ error: 'Forbidden: Only the Main Admin can perform this action.' });
  }
  return next();
}

module.exports = {
  verifyStudent,
  verifyAdmin,
  requireMainAdmin,
  isAllowedAdminRole,
  setStudentCookie,
  timingSafeEqualStr,
};
