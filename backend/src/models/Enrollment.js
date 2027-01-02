const mongoose = require('mongoose');

const phaseProgressSchema = new mongoose.Schema(
  {
    phaseNumber: { type: Number, required: true, enum: [1, 2, 3] },
    status: {
      type: String,
      enum: ['Locked', 'Unlocked', 'Pending Review', 'Passed', 'Rejected'],
      default: 'Locked',
    },
    githubUrl: { type: String, default: '' },
    youtubeUrl: { type: String, default: '' },
    youtubeVideoId: { type: String, default: '' },
    adminComment: { type: String, default: '' },
    submittedAt: { type: Date, default: null },
    reviewedAt: { type: Date, default: null },
  },
  { _id: false }
);

const enrollmentSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    internshipId: { type: mongoose.Schema.Types.ObjectId, ref: 'Internship', required: true },
    phases: {
      type: [phaseProgressSchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length === 3,
        message: 'Enrollment must track 3 phases.',
      },
    },
    allPhasesPassed: { type: Boolean, default: false },
    status: { type: String, enum: ['In Progress', 'Completed'], default: 'In Progress' },
    enrolledAt: { type: Date, default: Date.now },
    completedAt: { type: Date, default: null },
    phase1ReminderSentAt: { type: Date, default: null },
    offerLetterEmailSentAt: { type: Date, default: null },
    offerLetterDownloadedAt: { type: Date, default: null },
    consentAcceptedAt: { type: Date, default: null },
    offerEmailConsent: { type: Boolean, default: false },
    originalWorkConfirmed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

enrollmentSchema.index({ studentId: 1, internshipId: 1 }, { unique: true });
enrollmentSchema.index({ studentId: 1, createdAt: -1 });
enrollmentSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Enrollment', enrollmentSchema);
