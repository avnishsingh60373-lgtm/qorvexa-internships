const mongoose = require('mongoose');

const testimonialSchema = new mongoose.Schema(
  {
    studentName: { type: String, required: true, trim: true, maxlength: 80 },
    roleOrCollege: { type: String, default: '', trim: true, maxlength: 100 },
    trackTitle: { type: String, required: true, trim: true, maxlength: 120 },
    quote: { type: String, required: true, trim: true, maxlength: 450 },
    caseStudySummary: { type: String, default: '', trim: true, maxlength: 360 },
    projectUrl: { type: String, default: '', trim: true, maxlength: 300 },
    certificateCode: { type: String, default: '', trim: true, uppercase: true, maxlength: 40 },
    rating: { type: Number, min: 1, max: 5, default: 5 },
    displayOrder: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

testimonialSchema.index({ isPublished: 1, displayOrder: 1, createdAt: -1 });

module.exports = mongoose.model('Testimonial', testimonialSchema);
