const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/qorvexa_internships',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  jwtStudentSecret: process.env.JWT_STUDENT_SECRET || 'dev_student_secret_change_me',
  jwtAdminSecret: process.env.JWT_ADMIN_SECRET || 'dev_admin_secret_change_me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  adminJwtExpiresIn: process.env.ADMIN_JWT_EXPIRES_IN || '8h',
  adminUserId: process.env.ADMIN_USER_ID || 'qorvexa_admin',
  adminPassword: process.env.ADMIN_PASSWORD || 'QorvexaAdmin@2026!',
  adminName: process.env.ADMIN_NAME || 'Qorvexa Administrator',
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
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  },
};

module.exports = env;
