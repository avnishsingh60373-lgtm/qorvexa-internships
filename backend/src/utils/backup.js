const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const Internship = require('../models/Internship');
const Enrollment = require('../models/Enrollment');
const Payment = require('../models/Payment');
const Certificate = require('../models/Certificate');
const Settings = require('../models/Settings');
const BlogPost = require('../models/BlogPost');

const BACKUP_DIR = path.resolve(__dirname, '../../../backups');

function ensureBackupDir() {
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }
}

async function runDatabaseBackup({ manual = false } = {}) {
  ensureBackupDir();
  const now = new Date();
  const datePart = now.toISOString().slice(0, 10);
  const filename = manual
    ? `qorvexa-backup-${datePart}-${Date.now()}.json`
    : `qorvexa-backup-${datePart}.json`;
  const filePath = path.join(BACKUP_DIR, filename);

  const [users, internships, enrollments, payments, certificates, settings, blogPosts] =
    await Promise.all([
      User.find().select('-passwordHash -otpCodeHash -otpHash -resetTokenHash').lean(),
      Internship.find().lean(),
      Enrollment.find().lean(),
      Payment.find().lean(),
      Certificate.find().lean(),
      Settings.find().lean(),
      BlogPost.find().lean(),
    ]);

  const payload = {
    createdAt: now.toISOString(),
    counts: {
      users: users.length,
      internships: internships.length,
      enrollments: enrollments.length,
      payments: payments.length,
      certificates: certificates.length,
      blogPosts: blogPosts.length,
    },
    data: { users, internships, enrollments, payments, certificates, settings, blogPosts },
  };

  fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf8');
  const stats = fs.statSync(filePath);
  return { filename, sizeBytes: stats.size, counts: payload.counts };
}

function listBackups() {
  ensureBackupDir();
  return fs
    .readdirSync(BACKUP_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => {
      const fullPath = path.join(BACKUP_DIR, f);
      const st = fs.statSync(fullPath);
      return {
        filename: f,
        sizeBytes: st.size,
        updatedAt: st.mtime.toISOString(),
      };
    })
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    .slice(0, 20);
}

function getBackupFilePath(filename) {
  const safe = path.basename(String(filename || ''));
  if (!safe.endsWith('.json')) return null;
  const full = path.join(BACKUP_DIR, safe);
  if (!fs.existsSync(full)) return null;
  return full;
}

function startDailyBackupScheduler() {
  const todayFile = path.join(BACKUP_DIR, `qorvexa-backup-${new Date().toISOString().slice(0, 10)}.json`);
  if (!fs.existsSync(todayFile)) {
    runDatabaseBackup({ manual: false }).catch((err) =>
      console.error('Initial daily backup failed:', err.message)
    );
  }
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;
  const timer = setInterval(() => {
    runDatabaseBackup({ manual: false }).catch((err) =>
      console.error('Scheduled daily backup failed:', err.message)
    );
  }, ONE_DAY_MS);
  if (typeof timer.unref === 'function') {
    timer.unref();
  }
  return timer;
}

module.exports = {
  runDatabaseBackup,
  listBackups,
  getBackupFilePath,
  startDailyBackupScheduler,
};
