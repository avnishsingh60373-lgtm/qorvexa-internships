const crypto = require('crypto');
const Razorpay = require('razorpay');
const env = require('../config/env');
const Payment = require('../models/Payment');
const Settings = require('../models/Settings');
const Notification = require('../models/Notification');
const { issueCertificate } = require('./certificate');

function getEffectiveAmount(enrollment, settings) {
  return enrollment.internshipId && typeof enrollment.internshipId.feeInr === 'number'
    ? enrollment.internshipId.feeInr
    : settings.feeInr;
}

function getRazorpayClient() {
  if (!env.razorpay.keyId || !env.razorpay.keySecret) {
    const err = new Error('Razorpay API keys are not configured in .env.');
    err.status = 503;
    throw err;
  }
  return new Razorpay({
    key_id: env.razorpay.keyId,
    key_secret: env.razorpay.keySecret,
  });
}

async function createManualUpiPayment({ enrollment, student, utr }) {
  const cleanUtr = String(utr || '').trim();
  if (!/^\d{12}$/.test(cleanUtr)) {
    const err = new Error('UTR must be a valid 12-digit numeric transaction ID.');
    err.status = 400;
    throw err;
  }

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

  const duplicateUtr = await Payment.findOne({ utr: cleanUtr });
  if (duplicateUtr) {
    const err = new Error('This UTR has already been submitted. Duplicate UTRs are not allowed.');
    err.status = 409;
    throw err;
  }

  const settings = await Settings.getGlobal();
  const amount = getEffectiveAmount(enrollment, settings);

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

async function createRazorpayOrder({ enrollment, student }) {
  const settings = await Settings.getGlobal();
  if (!settings.razorpayEnabled) {
    const err = new Error('Razorpay checkout is currently disabled in Admin Settings.');
    err.status = 400;
    throw err;
  }

  const completed = await Payment.findOne({
    enrollmentId: enrollment._id,
    status: { $in: ['Verified', 'Certificate Issued'] },
  });
  if (completed) {
    const err = new Error(`Payment is already ${completed.status} for this enrollment.`);
    err.status = 409;
    throw err;
  }

  const amount = getEffectiveAmount(enrollment, settings);
  if (amount <= 0) {
    const err = new Error('Certificate fee is Rs 0; Razorpay order is not required.');
    err.status = 400;
    throw err;
  }

  const client = getRazorpayClient();
  const order = await client.orders.create({
    amount: Math.round(amount * 100),
    currency: 'INR',
    receipt: `qrx_${String(enrollment._id).slice(-12)}`,
    notes: {
      enrollmentId: String(enrollment._id),
      studentId: String(student._id),
    },
  });

  const payment = await Payment.create({
    enrollmentId: enrollment._id,
    studentId: student._id,
    internshipId: enrollment.internshipId._id || enrollment.internshipId,
    amount,
    gateway: 'razorpay',
    razorpayOrderId: order.id,
    status: 'Pending',
  });

  return { order, payment, keyId: env.razorpay.keyId };
}

async function verifyRazorpayPayment({
  enrollment,
  student,
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
}) {
  if (!env.razorpay.keySecret) {
    const err = new Error('Razorpay secret key is not configured.');
    err.status = 503;
    throw err;
  }

  const expected = crypto
    .createHmac('sha256', env.razorpay.keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  if (expected !== razorpaySignature) {
    const err = new Error('Razorpay payment signature verification failed.');
    err.status = 400;
    throw err;
  }

  const payment = await Payment.findOne({
    enrollmentId: enrollment._id,
    studentId: student._id,
    razorpayOrderId,
    gateway: 'razorpay',
  });

  if (!payment) {
    const err = new Error('Matching Razorpay order not found.');
    err.status = 404;
    throw err;
  }

  if (payment.status === 'Certificate Issued') {
    return { payment, alreadyIssued: true };
  }

  payment.razorpayPaymentId = razorpayPaymentId;
  payment.razorpaySignature = razorpaySignature;
  payment.status = 'Verified';
  payment.verifiedBy = 'razorpay_auto';
  payment.verifiedAt = new Date();
  await payment.save();

  const { certificate } = await issueCertificate({
    type: 'Paid',
    studentId: student._id,
    studentName: student.name,
    studentEmail: student.email,
    internship: enrollment.internshipId,
    enrollmentId: enrollment._id,
    paymentId: payment._id,
    startDate: enrollment.enrolledAt,
    completionDate: enrollment.completedAt || new Date(),
    issuedByAdmin: 'razorpay_auto',
    sendMail: true,
  });

  payment.status = 'Certificate Issued';
  await payment.save();

  await Notification.create({
    userId: student._id,
    title: 'Payment Verified & Certificate Issued',
    message: `Razorpay payment (${razorpayPaymentId}) verified automatically. Certificate ${certificate.certificateNumber} is ready!`,
    type: 'success',
  });

  return { payment, certificate };
}

module.exports = {
  createManualUpiPayment,
  createRazorpayOrder,
  verifyRazorpayPayment,
};
