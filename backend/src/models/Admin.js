const mongoose = require('mongoose');

const adminSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, enum: ['main', 'co_admin'], required: true, unique: true, default: 'main' },
    createdBy: { type: String, default: null },
    email: { type: String, default: '', lowercase: true, trim: true },
    isEmailVerified: { type: Boolean, default: false },
    requireEmailOtp: { type: Boolean, default: true },
    otpCodeHash: { type: String, default: null },
    otpExpiresAt: { type: Date, default: null },
    otpAttempts: { type: Number, default: 0 },
    // Single Co-Admin slot (shares main Admin User ID + Password, separate Gmail + OTP + session version)
    coAdminEmail: { type: String, default: '', lowercase: true, trim: true },
    coAdminName: { type: String, default: '', trim: true },
    coAdminVerified: { type: Boolean, default: false },
    coAdminOtpCodeHash: { type: String, default: null },
    coAdminOtpExpiresAt: { type: Date, default: null },
    coAdminOtpAttempts: { type: Number, default: 0 },
    coAdminTokenVersion: { type: Number, default: 0 },
    coAdminLastLoginAt: { type: Date, default: null },
    coAdminCreatedAt: { type: Date, default: null },
    passwordHash: { type: String, required: true },
    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

adminSchema.methods.isLocked = function isLocked() {
  return Boolean(this.lockUntil && this.lockUntil.getTime() > Date.now());
};

module.exports = mongoose.model('Admin', adminSchema);
