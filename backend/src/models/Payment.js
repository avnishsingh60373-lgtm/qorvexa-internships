const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    enrollmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Enrollment', required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    internshipId: { type: mongoose.Schema.Types.ObjectId, ref: 'Internship', required: true },
    utr: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: [/^\d{12}$/, 'UTR must be exactly 12 digits'],
    },
    amount: { type: Number, required: true, min: 0 },
    upiId: { type: String, required: true, trim: true },
    gateway: { type: String, default: 'manual_upi' },
    status: {
      type: String,
      enum: ['Pending', 'Verified', 'Certificate Issued', 'Rejected'],
      default: 'Pending',
    },
    rejectionReason: { type: String, default: '' },
    verifiedBy: { type: String, default: null },
    verifiedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

paymentSchema.index({ enrollmentId: 1, status: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
