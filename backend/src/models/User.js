const mongoose = require('mongoose');
const { encryptField, decryptField } = require('../utils/crypto');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Optional Indian mobile number — AES-256-GCM encrypted at rest in MongoDB
    phone: {
      type: String,
      required: false,
      default: '',
      trim: true,
      maxlength: 300,
      set: encryptField,
      get: decryptField,
    },
    age: { type: Number, min: 13, max: 100, default: null },
    guardianConsent: { type: Boolean, default: false },
    termsAcceptedAt: { type: Date, default: null },
    privacyAcceptedAt: { type: Date, default: null },
    dataProcessingConsentAt: { type: Date, default: null },
    consentVersion: { type: String, default: '2026-12' },
    college: { type: String, required: true, trim: true, minlength: 2, maxlength: 150 },
    passwordHash: { type: String, required: true },
    isEmailVerified: { type: Boolean, default: false },
    otpCodeHash: { type: String, default: null },
    otpExpiresAt: { type: Date, default: null },
    otpAttempts: { type: Number, default: 0 },
    resetTokenHash: { type: String, default: null },
    resetTokenExpiresAt: { type: Date, default: null },
    bookmarks: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Internship' }],
    preferredCategories: { type: [String], default: [] },
    preferredLevel: {
      type: String,
      enum: ['Any', 'Beginner', 'Intermediate', 'Advanced'],
      default: 'Any',
    },
    referralCode: { type: String, unique: true, sparse: true, trim: true },
    referredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    referralCount: { type: Number, default: 0 },
    coins: { type: Number, default: 0 },
    loginStreak: { type: Number, default: 0 },
    lastCoinDate: { type: String, default: '' },
    freeRewardUnlocked: { type: Boolean, default: false },
    freeRewardUsed: { type: Boolean, default: false },
    emailOptOut: { type: Boolean, default: false },
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true, toJSON: { getters: true }, toObject: { getters: true } }
);

userSchema.index({ coins: -1, loginStreak: -1 });
userSchema.index({ createdAt: -1 });

module.exports = mongoose.model('User', userSchema);
