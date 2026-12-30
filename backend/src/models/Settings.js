const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    _id: { type: String, default: 'global' },
    upiId: { type: String, default: 'qorvexa@upi', trim: true },
    upiQrPath: { type: String, default: '' },
    signaturePath: { type: String, default: '' },
    feeInr: { type: Number, default: 59, min: 0 },
    manualReview: { type: Boolean, default: false },
    autoInspect: { type: Boolean, default: true },
    showComplimentaryPublicly: { type: Boolean, default: false },
    razorpayEnabled: { type: Boolean, default: false },
    contactEmail: { type: String, default: 'support@qorvexa.in', trim: true },
    accreditationText: { type: String, default: '', trim: true },
    siteTitle: { type: String, default: 'Qorvexa', trim: true, maxlength: 60 },
    defaultMetaDescription: {
      type: String,
      default: 'Project-based virtual internships with 3 GitHub & YouTube phases and QR-verified certificates.',
      trim: true,
      maxlength: 160,
    },
    googleSiteVerification: { type: String, default: '', trim: true },
    announcementEnabled: { type: Boolean, default: false },
    announcementText: { type: String, default: '', trim: true, maxlength: 220 },
    signatoryName: { type: String, default: 'AS . Rathore', trim: true, maxlength: 80 },
    signatoryTitle: { type: String, default: 'Founder & Program Head', trim: true, maxlength: 120 },
    certificateTheme: { type: String, enum: ['navy', 'teal', 'gold'], default: 'navy' },
    // Global Festival Discount (applies server-side to all internships when active)
    festivalDiscountEnabled: { type: Boolean, default: false },
    festivalName: { type: String, default: '', trim: true, maxlength: 80 },
    festivalDiscountType: { type: String, enum: ['percent', 'flat'], default: 'percent' },
    festivalDiscountValue: { type: Number, default: 0, min: 0, max: 100000 },
    festivalStartsAt: { type: Date, default: null },
    festivalEndsAt: { type: Date, default: null },
  },
  { timestamps: true }
);

settingsSchema.statics.getGlobal = async function getGlobal() {
  let doc = await this.findById('global');
  if (!doc) {
    doc = await this.create({ _id: 'global' });
  }
  return doc;
};

module.exports = mongoose.model('Settings', settingsSchema);
