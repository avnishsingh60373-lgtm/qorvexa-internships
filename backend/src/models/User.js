const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true, minlength: 10, maxlength: 20 },
    college: { type: String, required: true, trim: true, minlength: 2, maxlength: 150 },
    passwordHash: { type: String, required: true },
    isEmailVerified: { type: Boolean, default: false },
    otpCodeHash: { type: String, default: null },
    otpExpiresAt: { type: Date, default: null },
    otpAttempts: { type: Number, default: 0 },
    resetTokenHash: { type: String, default: null },
    resetTokenExpiresAt: { type: Date, default: null },
    bookmarks: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Internship' }],
    referralCode: { type: String, unique: true, sparse: true, trim: true },
    referredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    referralCount: { type: Number, default: 0 },
    coins: { type: Number, default: 0 },
    loginStreak: { type: Number, default: 0 },
    lastCoinDate: { type: String, default: '' },
    freeRewardUnlocked: { type: Boolean, default: false },
    freeRewardUsed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
