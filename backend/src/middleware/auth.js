const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const Admin = require('../models/Admin');

async function verifyStudent(req, res, next) {
  try {
    const token = req.cookies?.qorvexa_student_token;
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }
    const payload = jwt.verify(token, env.jwtStudentSecret);
    if (!payload || payload.role !== 'student' || !payload.id) {
      return res.status(403).json({ error: 'Access denied. Student account required.' });
    }
    const user = await User.findById(payload.id).select('-passwordHash -otpCodeHash -resetTokenHash');
    if (!user) {
      return res.status(401).json({ error: 'Account not found. Please log in again.' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });
  }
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

    const payload = jwt.verify(adminToken, env.jwtAdminSecret);
    if (!payload || payload.role !== 'admin' || !payload.id) {
      return res.status(403).json({ error: 'Forbidden: Admin privileges required.' });
    }

    const admin = await Admin.findById(payload.id).select('-passwordHash');
    if (!admin) {
      return res.status(401).json({ error: 'Admin account not found.' });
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

module.exports = { verifyStudent, verifyAdmin };
