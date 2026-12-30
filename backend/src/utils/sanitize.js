const env = require('../config/env');
const { calculateDiscountedFee } = require('./pricing');

function sanitizePaymentForStudent(payment) {
  if (!payment) return null;
  const p = typeof payment.toObject === 'function' ? payment.toObject() : payment;
  return {
    _id: p._id,
    enrollmentId: p.enrollmentId,
    internshipId: p.internshipId,
    amount: p.amount,
    gateway: p.gateway,
    utr: p.utr,
    razorpayOrderId: p.razorpayOrderId,
    razorpayPaymentId: p.razorpayPaymentId,
    status: p.status,
    rejectionReason: p.rejectionReason,
    verifiedAt: p.verifiedAt,
    createdAt: p.createdAt,
  };
}

function sanitizeCertificateForStudent(cert) {
  if (!cert) return null;
  const c = typeof cert.toObject === 'function' ? cert.toObject() : cert;
  return {
    _id: c._id,
    certificateNumber: c.certificateNumber,
    studentName: c.studentName,
    internshipTitle: c.internshipTitle,
    completedPhases: c.completedPhases,
    issueDate: c.issueDate,
    status: c.status,
    verificationCount: c.verificationCount || 0,
    createdAt: c.createdAt,
  };
}

function sanitizePublicSettings(settings) {
  if (!settings) return null;
  const festivalDiscount = calculateDiscountedFee(settings.feeInr ?? 59, settings);
  const rawContact = String(settings.contactEmail || '').trim().toLowerCase();
  const isPersonalAdminEmail = Boolean(env.adminEmail && rawContact === env.adminEmail.toLowerCase());
  return {
    upiId: settings.upiId,
    upiQrUrl: settings.upiQrPath ? `/uploads/${settings.upiQrPath}` : '',
    feeInr: festivalDiscount.finalFee,
    baseFeeInr: festivalDiscount.baseFee,
    festivalDiscount,
    manualReview: settings.manualReview,
    contactEmail: isPersonalAdminEmail ? '' : settings.contactEmail || '',
    accreditationText: settings.accreditationText || '',
    announcementEnabled: Boolean(settings.announcementEnabled),
    announcementText: settings.announcementText || '',
    siteTitle: settings.siteTitle || 'Qorvexa Internships',
    defaultMetaDescription:
      settings.defaultMetaDescription ||
      'Project-based virtual internships with 3 GitHub & YouTube phases and QR-verified certificates.',
    googleSiteVerification: settings.googleSiteVerification || '',
  };
}

module.exports = {
  sanitizePaymentForStudent,
  sanitizeCertificateForStudent,
  sanitizePublicSettings,
};
