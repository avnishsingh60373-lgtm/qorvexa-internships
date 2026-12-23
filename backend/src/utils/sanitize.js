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
  return {
    upiId: settings.upiId,
    upiQrUrl: settings.upiQrPath ? `/uploads/${settings.upiQrPath}` : '',
    feeInr: settings.feeInr,
    manualReview: settings.manualReview,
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
