const crypto = require('crypto');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

function requireSecret(name, { allowEphemeralInDev = false } = {}) {
  const val = String(process.env[name] || '').trim();
  if (isProd) {
    if (!val || val.length < 16) {
      throw new Error(
        `[Security] Missing or weak production secret "${name}". Set a strong random value (16+ chars) in environment.`
      );
    }
    return val;
  }
  if (val) return val;
  if (allowEphemeralInDev) {
    console.warn(`[Security] "${name}" not set in .env; generating ephemeral dev secret for this process.`);
    return crypto.randomBytes(32).toString('hex');
  }
  return '';
}

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/qorvexa_internships',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  jwtStudentSecret: requireSecret('JWT_STUDENT_SECRET', { allowEphemeralInDev: true }),
  jwtAdminSecret: requireSecret('JWT_ADMIN_SECRET', { allowEphemeralInDev: true }),
  dataEncryptionKey: String(process.env.DATA_ENCRYPTION_KEY || '').trim(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  adminJwtExpiresIn: process.env.ADMIN_JWT_EXPIRES_IN || '8h',
  adminUserId: process.env.ADMIN_USER_ID || 'qorvexa_admin',
  adminPassword: requireSecret('ADMIN_PASSWORD', { allowEphemeralInDev: false }),
  adminName: process.env.ADMIN_NAME || 'Qorvexa Administrator',
  adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  defaultUpiId: process.env.DEFAULT_UPI_ID || 'qorvexa@upi',
  defaultFeeInr: Number(process.env.DEFAULT_FEE_INR) || 59,
  defaultContactEmail: process.env.DEFAULT_CONTACT_EMAIL || 'support@qorvexa.in',
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || '"Qorvexa Internships" <no-reply@qorvexa.in>',
  },
  brevoApiKey: String(process.env.BREVO_API_KEY || '').trim(),
  resendApiKey: String(process.env.RESEND_API_KEY || '').trim(),
  emailFrom: String(process.env.EMAIL_FROM || '').trim(),
  gmailApi: {
    clientId: String(process.env.GMAIL_CLIENT_ID || '').trim(),
    clientSecret: String(process.env.GMAIL_CLIENT_SECRET || '').trim(),
    refreshToken: String(process.env.GMAIL_REFRESH_TOKEN || '').trim(),
  },
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  },
};

module.exports = env;
