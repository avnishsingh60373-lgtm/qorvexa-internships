const crypto = require('crypto');
const Razorpay = require('razorpay');
const env = require('../config/env');
const Payment = require('../models/Payment');
const Settings = require('../models/Settings');
const Notification = require('../models/Notification');
const { timingSafeEqualStr } = require('../middleware/auth');
const { calculateDiscountedFee } = require('../utils/pricing');
const { issueCertificate } = require('./certificate');
const Enrollment = require('../models/Enrollment');
const User = require('../models/User');

function getEffectiveAmount(enrollment, settings) {
  const baseFee =
    enrollment.internshipId && typeof enrollment.internshipId.feeInr === 'number'
      ? enrollment.internshipId.feeInr
      : settings.feeInr;
  return calculateDiscountedFee(baseFee, settings).finalFee;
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

  if (!timingSafeEqualStr(expected, razorpaySignature)) {
    const err = new Error('Razorpay payment signature verification failed.');
    err.status = 400;
    throw err;
  }

  const existing = await Payment.findOne({
    enrollmentId: enrollment._id,
    studentId: student._id,
    razorpayOrderId,
    gateway: 'razorpay',
  });

  if (!existing) {
    const err = new Error('Matching Razorpay order not found.');
    err.status = 404;
    throw err;
  }

  if (existing.status === 'Certificate Issued') {
    return { payment: existing, alreadyIssued: true };
  }

  // Server-side verification with Razorpay API: confirm order, amount, currency & captured status
  const client = getRazorpayClient();
  const rzpPayment = await client.payments.fetch(razorpayPaymentId);
  if (
    !rzpPayment ||
    rzpPayment.order_id !== razorpayOrderId ||
    rzpPayment.currency !== 'INR' ||
    Number(rzpPayment.amount) !== Math.round(Number(existing.amount) * 100) ||
    rzpPayment.status !== 'captured'
  ) {
    const err = new Error('Razorpay payment verification failed (status/amount/order mismatch).');
    err.status = 400;
    throw err;
  }

  // Atomic state claim prevents duplicate certificates when browser verify and webhook race
  const payment = await Payment.findOneAndUpdate(
    { _id: existing._id, status: 'Pending' },
    {
      $set: {
        razorpayPaymentId,
        razorpaySignature,
        status: 'Verified',
        verifiedBy: 'razorpay_auto',
        verifiedAt: new Date(),
      },
    },
    { new: true }
  );

  if (!payment) {
    const latest = await Payment.findById(existing._id);
    return { payment: latest || existing, alreadyIssued: true };
  }

  try {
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
  } catch (err) {
    // Allow safe retry if issuing threw before completion (unless cert already exists)
    if (err.status === 409) {
      payment.status = 'Certificate Issued';
      await payment.save().catch(() => {});
      return { payment, alreadyIssued: true };
    }
    await Payment.findByIdAndUpdate(payment._id, {
      $set: { status: 'Pending', verifiedBy: null, verifiedAt: null },
    }).catch(() => {});
    throw err;
  }
}

async function handleRazorpayWebhook(rawBody, signature) {
  if (!env.razorpay.webhookSecret) {
    const err = new Error('Razorpay webhook secret is not configured.');
    err.status = 503;
    throw err;
  }
  if (!signature || typeof signature !== 'string' || !Buffer.isBuffer(rawBody)) {
    const err = new Error('Missing webhook signature or payload.');
    err.status = 400;
    throw err;
  }

  const expected = crypto
    .createHmac('sha256', env.razorpay.webhookSecret)
    .update(rawBody)
    .digest('hex');

  if (!timingSafeEqualStr(expected, signature)) {
    const err = new Error('Invalid Razorpay webhook signature.');
    err.status = 400;
    throw err;
  }

  let event;
  try {
    event = JSON.parse(rawBody.toString('utf8'));
  } catch {
    const err = new Error('Malformed webhook JSON.');
    err.status = 400;
    throw err;
  }

  // Only fulfill on captured payments; ignore failed/authorized/other events
  if (event?.event !== 'payment.captured') {
    return { ignored: true, event: event?.event || 'unknown' };
  }

  const entity = event?.payload?.payment?.entity;
  if (!entity?.order_id || !entity?.id) {
    return { ignored: true, reason: 'missing_entity_fields' };
  }

  const existing = await Payment.findOne({
    razorpayOrderId: entity.order_id,
    gateway: 'razorpay',
  });
  if (!existing) {
    return { ignored: true, reason: 'order_not_found' };
  }
  if (
    entity.currency !== 'INR' ||
    Number(entity.amount) !== Math.round(Number(existing.amount) * 100)
  ) {
    return { ignored: true, reason: 'amount_or_currency_mismatch' };
  }
  if (existing.status === 'Certificate Issued') {
    return { alreadyIssued: true };
  }

  // Atomic state claim prevents duplicate certs on webhook retries or race with browser verify
  const claimed = await Payment.findOneAndUpdate(
    { _id: existing._id, status: 'Pending' },
    {
      $set: {
        razorpayPaymentId: entity.id,
        status: 'Verified',
        verifiedBy: 'razorpay_webhook',
        verifiedAt: new Date(),
      },
    },
    { new: true }
  );
  if (!claimed) {
    return { alreadyIssued: true };
  }

  try {
    const [enrollment, student] = await Promise.all([
      Enrollment.findById(claimed.enrollmentId).populate('internshipId'),
      User.findById(claimed.studentId),
    ]);
    if (!enrollment || !student || !enrollment.allPhasesPassed) {
      await Payment.findByIdAndUpdate(claimed._id, {
        $set: { status: 'Pending', verifiedBy: null, verifiedAt: null },
      }).catch(() => {});
      return { ignored: true, reason: 'enrollment_not_eligible' };
    }

    const { certificate } = await issueCertificate({
      type: 'Paid',
      studentId: student._id,
      studentName: student.name,
      studentEmail: student.email,
      internship: enrollment.internshipId,
      enrollmentId: enrollment._id,
      paymentId: claimed._id,
      startDate: enrollment.enrolledAt,
      completionDate: enrollment.completedAt || new Date(),
      issuedByAdmin: 'razorpay_webhook',
      sendMail: true,
    });

    claimed.status = 'Certificate Issued';
    await claimed.save();

    await Notification.create({
      userId: student._id,
      title: 'Payment Verified & Certificate Issued',
      message: `Razorpay payment (${entity.id}) verified. Certificate ${certificate.certificateNumber} is ready!`,
      type: 'success',
    });

    return { ok: true, certificateNumber: certificate.certificateNumber };
  } catch (err) {
    if (err.status === 409) {
      claimed.status = 'Certificate Issued';
      await claimed.save().catch(() => {});
      return { alreadyIssued: true };
    }
    await Payment.findByIdAndUpdate(claimed._id, {
      $set: { status: 'Pending', verifiedBy: null, verifiedAt: null },
    }).catch(() => {});
    throw err;
  }
}

module.exports = {
  createManualUpiPayment,
  createRazorpayOrder,
  verifyRazorpayPayment,
  handleRazorpayWebhook,
};
