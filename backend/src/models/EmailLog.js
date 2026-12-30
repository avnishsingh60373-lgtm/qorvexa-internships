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

emailLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('EmailLog', emailLogSchema);
