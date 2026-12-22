const Counter = require('../models/Counter');
const Certificate = require('../models/Certificate');
const Settings = require('../models/Settings');
const { generateCertificatePdfBuffer } = require('./pdf');
const { sendEmail } = require('./email');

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

  const settings = await Settings.getGlobal();
  const pdfBuffer = await generateCertificatePdfBuffer(cert, settings);

  if (sendMail) {
    await sendEmail({
      to: normalizedEmail,
      subject: `Your Qorvexa Internship Certificate (${cert.certificateNumber})`,
      html: `
        <p>Dear ${cert.studentName},</p>
        <p>Congratulations! Your Certificate of Completion for <strong>${cert.internshipTitle}</strong> has been issued.</p>
        <p><strong>Certificate Number:</strong> ${cert.certificateNumber}</p>
        <p>Your certificate PDF is attached to this email.</p>
        <p>Regards,<br/>Qorvexa Internships</p>
      `,
      attachments: [
        {
          filename: `${cert.certificateNumber}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ],
    });
  }

  return { certificate: cert, pdfBuffer };
}

module.exports = { generateCertificateNumber, issueCertificate };
