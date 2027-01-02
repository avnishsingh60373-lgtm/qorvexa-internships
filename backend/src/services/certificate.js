const Counter = require('../models/Counter');
const Certificate = require('../models/Certificate');
const Settings = require('../models/Settings');
const { generateCertificatePdfBuffer } = require('./pdf');
const env = require('../config/env');
const { sendEmail, escapeHtml, renderEmailTemplate } = require('./email');
const { addCertificateToGuard } = require('../utils/dbGuards');

async function generateCertificateNumber() {
  const year = new Date().getFullYear();
  const counterId = `cert_${year}`;
  const counter = await Counter.findOneAndUpdate(
    { _id: counterId },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  const padded = String(counter.seq).padStart(6, '0');
  return `QRX-${year}-${padded}`;
}

async function issueCertificate({
  type,
  studentId = null,
  studentName,
  studentEmail,
  internship,
  enrollmentId = null,
  paymentId = null,
  startDate,
  completionDate,
  reasonNote = '',
  issuedByAdmin = null,
  reissuedFrom = null,
  sendMail = true,
}) {
  const normalizedEmail = studentEmail.toLowerCase().trim();

  // Enforce no duplicate active (Valid) certificate for same email + internship
  const existing = await Certificate.findOne({
    studentEmail: normalizedEmail,
    internshipId: internship._id,
    status: 'Valid',
  });
  if (existing) {
    const err = new Error(
      `An active certificate (${existing.certificateNumber}) already exists for ${normalizedEmail} in ${internship.title}.`
    );
    err.status = 409;
    throw err;
  }

  const certificateNumber = await generateCertificateNumber();
  const phasesSnapshot = internship.phases
    .slice()
    .sort((a, b) => a.phaseNumber - b.phaseNumber)
    .map((p) => p.title);

  const cert = await Certificate.create({
    certificateNumber,
    type,
    status: 'Valid',
    studentId,
    studentName: studentName.trim(),
    studentEmail: normalizedEmail,
    internshipId: internship._id,
    internshipTitle: internship.title,
    duration: internship.duration || '4 Weeks',
    phasesSnapshot,
    enrollmentId,
    paymentId,
    startDate,
    completionDate,
    issueDate: new Date(),
    reasonNote,
    issuedByAdmin,
    reissuedFrom,
  });

  // Keep Bloom filter & negative cache in sync immediately
  addCertificateToGuard(cert.certificateNumber);

  let pdfBuffer = null;
  try {
    const settings = await Settings.getGlobal();
    pdfBuffer = await generateCertificatePdfBuffer(cert, settings);
  } catch (err) {
    console.error(`[Certificate PDF Error] ${cert.certificateNumber}:`, err.message);
  }

  if (sendMail) {
    const verifyUrl = `${env.frontendUrl.replace(/\/$/, '')}/verify?cert=${encodeURIComponent(
      cert.certificateNumber
    )}`;
    await sendEmail({
      to: normalizedEmail,
      subject: `Your Qorvexa Certificate — ${cert.certificateNumber}`,
      html: renderEmailTemplate({
        badge: 'Certificate Issued',
        title: 'Congratulations, you graduated!',
        greeting: `Hi ${cert.studentName},`,
        intro: `Your verified Certificate of Completion for <strong>${escapeHtml(cert.internshipTitle)}</strong> is ready.`,
        metaRows: [
          { label: 'Certificate ID', value: cert.certificateNumber },
          { label: 'Track', value: cert.internshipTitle },
        ],
        ctaLabel: 'Verify Certificate →',
        ctaUrl: verifyUrl,
        note: pdfBuffer
          ? 'Your high-resolution certificate PDF is attached to this email.'
          : 'Download your certificate PDF anytime from your dashboard.',
      }),
      attachments: pdfBuffer
        ? [
            {
              filename: `${cert.certificateNumber}.pdf`,
              content: pdfBuffer,
              contentType: 'application/pdf',
            },
          ]
        : [],
    });
  }

  return { certificate: cert, pdfBuffer };
}

module.exports = { generateCertificateNumber, issueCertificate };
