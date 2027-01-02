const mongoose = require('mongoose');

const certificateSchema = new mongoose.Schema(
  {
    certificateNumber: { type: String, required: true, unique: true, trim: true },
    type: { type: String, enum: ['Paid', 'Complimentary'], required: true, default: 'Paid' },
    status: { type: String, enum: ['Valid', 'Revoked'], required: true, default: 'Valid' },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    studentName: { type: String, required: true, trim: true },
    studentEmail: { type: String, required: true, lowercase: true, trim: true },
    internshipId: { type: mongoose.Schema.Types.ObjectId, ref: 'Internship', required: true },
    internshipTitle: { type: String, required: true, trim: true },
    duration: { type: String, default: '4 Weeks', trim: true },
    phasesSnapshot: {
      type: [String],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length === 3,
        message: 'Certificate must snapshot 3 completed phases.',
      },
    },
    enrollmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Enrollment', default: null },
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment', default: null },
    startDate: { type: Date, required: true },
    completionDate: { type: Date, required: true },
    issueDate: { type: Date, required: true, default: Date.now },
    reasonNote: { type: String, default: '', trim: true },
    issuedByAdmin: { type: String, default: null },
    revokedAt: { type: Date, default: null },
    revokeReason: { type: String, default: '' },
    reissuedFrom: { type: mongoose.Schema.Types.ObjectId, ref: 'Certificate', default: null },
    verificationCount: { type: Number, default: 0 },
    lastVerifiedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Prevent duplicate active (Valid) certificates for the same email + internship
certificateSchema.index(
  { studentEmail: 1, internshipId: 1 },
  { unique: true, partialFilterExpression: { status: 'Valid' } }
);
certificateSchema.index({ studentId: 1, createdAt: -1 });

module.exports = mongoose.model('Certificate', certificateSchema);
