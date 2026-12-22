const Payment = require('../models/Payment');
const Settings = require('../models/Settings');

/**
 * Modular payment service.
 * Currently implements manual UPI UTR verification.
 * Additional gateways (e.g., Razorpay/Cashfree) can be added as new strategy handlers here.
 */
async function createManualUpiPayment({ enrollment, student, utr }) {
  const cleanUtr = String(utr || '').trim();
  if (!/^\d{12}$/.test(cleanUtr)) {
    const err = new Error('UTR must be a valid 12-digit numeric transaction ID.');
    err.status = 400;
    throw err;
  }

  // Enforce one active attempt per enrollment (Pending, Verified, or Certificate Issued blocks new submission)
  const activeAttempt = await Payment.findOne({
    enrollmentId: enrollment._id,
    status: { $in: ['Pending', 'Verified', 'Certificate Issued'] },
  });
  if (activeAttempt) {
    const err = new Error(
      `An active payment (${activeAttempt.status}) already exists for this enrollment.`
    );
    err.status = 409;
    throw err;
  }

  // Enforce unique UTR across all students
  const duplicateUtr = await Payment.findOne({ utr: cleanUtr });
  if (duplicateUtr) {
    const err = new Error('This UTR has already been submitted. Duplicate UTRs are not allowed.');
    err.status = 409;
    throw err;
  }

  const settings = await Settings.getGlobal();
  const amount =
    enrollment.internshipId && typeof enrollment.internshipId.feeInr === 'number'
      ? enrollment.internshipId.feeInr
      : settings.feeInr;

  const payment = await Payment.create({
    enrollmentId: enrollment._id,
    studentId: student._id,
    internshipId: enrollment.internshipId._id || enrollment.internshipId,
    utr: cleanUtr,
    amount,
    upiId: settings.upiId,
    gateway: 'manual_upi',
    status: 'Pending',
  });

  return payment;
}

module.exports = { createManualUpiPayment };
