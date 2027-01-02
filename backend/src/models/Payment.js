const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    enrollmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Enrollment', required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false, default: null },
    internshipId: { type: mongoose.Schema.Types.ObjectId, ref: 'Internship', required: true },
    utr: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      match: [/^\d{12}$/, 'UTR must be exactly 12 digits'],
    },
    amount: { type: Number, required: true, min: 0 },
    upiId: { type: String, default: '', trim: true },
    gateway: { type: String, enum: ['manual_upi', 'razorpay'], default: 'manual_upi' },
    razorpayOrderId: { type: String, default: '', index: true },
    razorpayPaymentId: { type: String, default: '' },
    razorpaySignature: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Pending', 'Verified', 'Certificate Issued', 'Rejected'],
      default: 'Pending',
    },
    rejectionReason: { type: String, default: '' },
    verifiedBy: { type: String, default: null },
    verifiedAt: { type: Date, default: null },
    termsAcceptedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

paymentSchema.index({ enrollmentId: 1, status: 1 });
paymentSchema.index({ status: 1, createdAt: -1 });
paymentSchema.index({ studentId: 1, createdAt: -1 });

module.exports = mongoose.model('Payment', paymentSchema);
