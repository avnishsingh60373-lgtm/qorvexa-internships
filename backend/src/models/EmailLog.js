const mongoose = require('mongoose');

const emailLogSchema = new mongoose.Schema(
  {
    toMasked: { type: String, required: true, trim: true },
    subjectSafe: { type: String, required: true, trim: true, maxlength: 180 },
    variant: { type: String, enum: ['student', 'admin', 'system'], default: 'student' },
    status: { type: String, enum: ['sent', 'failed', 'dev'], required: true, index: true },
    smtpConfigured: { type: Boolean, default: false },
    messageId: { type: String, default: '' },
    errorCode: { type: String, default: '' },
    errorMessage: { type: String, default: '', maxlength: 300 },
    hasAttachment: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Auto-expire email logs after 90 days to prevent unbounded Atlas storage growth
emailLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });
emailLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('EmailLog', emailLogSchema);
