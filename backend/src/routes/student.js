const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { z } = require('zod');
const Admin = require('../models/Admin');
const Internship = require('../models/Internship');
const User = require('../models/User');
const Enrollment = require('../models/Enrollment');
const Payment = require('../models/Payment');
const Certificate = require('../models/Certificate');
const Notification = require('../models/Notification');
const Settings = require('../models/Settings');
const { verifyStudent, setStudentCookie } = require('../middleware/auth');
const { utrLimiter, paymentOrderLimiter } = require('../middleware/rateLimit');
const {
  validateBody,
  validateGitHubRepoUrl,
  verifyGitHubRepoExists,
} = require('../middleware/validate');
const env = require('../config/env');
const {
  createManualUpiPayment,
  createRazorpayOrder,
  verifyRazorpayPayment,
} = require('../services/paymentGateway');
const {
  generateCertificatePdfBuffer,
  generateOfferLetterPdfBuffer,
  generateReceiptPdfBuffer,
} = require('../services/pdf');
const { sendEmail, escapeHtml, renderEmailTemplate } = require('../services/email');
const {
  sanitizePaymentForStudent,
  sanitizeCertificateForStudent,
} = require('../utils/sanitize');
const { calculateDiscountedFee } = require('../utils/pricing');
const { awardDailyLoginCoin } = require('../utils/coins');
const { issueCertificate } = require('../services/certificate');

const router = express.Router();

async function hasValidAdminCookie(req) {
  try {
    const token = req.cookies?.qorvexa_admin_token;
    if (!token) return false;
    const decoded = jwt.verify(token, env.jwtAdminSecret, { algorithms: ['HS256'] });
    if (!decoded || decoded.role !== 'admin') return false;
    const admin = await Admin.findById(decoded.id).select('_id tokenVersion').lean();
    if (!admin) return false;
    return (decoded.tokenVersion ?? 0) === (admin.tokenVersion ?? 0);
  } catch {
    return false;
  }
}

router.use(verifyStudent);

// Validate any :id / :internshipId route param is a valid Mongo ObjectId
router.param('id', (req, res, next, val) => {
  if (!mongoose.isValidObjectId(val)) {
    return res.status(400).json({ error: 'Invalid resource ID.' });
  }
  return next();
});
router.param('internshipId', (req, res, next, val) => {
  if (!mongoose.isValidObjectId(val)) {
    return res.status(400).json({ error: 'Invalid internship ID.' });
  }
  return next();
});

router.get('/dashboard', async (req, res, next) => {
  try {
    const [enrollments, payments, certificates, notifications, userWithBookmarks] = await Promise.all([
      Enrollment.find({ studentId: req.user._id })
        .populate('internshipId', 'title slug category duration level')
        .sort({ createdAt: -1 })
        .lean(),
      Payment.find({ studentId: req.user._id })
        .populate('internshipId', 'title')
        .sort({ createdAt: -1 })
        .lean(),
      Certificate.find({
        $or: [{ studentId: req.user._id }, { studentEmail: req.user.email }],
      })
        .sort({ issueDate: -1 })
        .lean(),
      Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(30).lean(),
      User.findById(req.user._id)
        .populate('bookmarks', 'title slug category duration level isActive')
        .select('bookmarks')
        .lean(),
    ]);

    const userDoc = await User.findById(req.user._id).select('-passwordHash -otpCodeHash -resetTokenHash');
    const coinResult = await awardDailyLoginCoin(userDoc);
    const activeUser = userDoc ? userDoc.toObject() : req.user;

    const bookmarks = (userWithBookmarks?.bookmarks || []).filter((b) => b && b.isActive !== false);
    const enrolledIds = new Set(enrollments.map((e) => String(e.internshipId?._id || e.internshipId)));
    const userPrefCats = Array.isArray(activeUser.preferredCategories)
      ? activeUser.preferredCategories.filter((c) => Internship.CATEGORIES.includes(c))
      : [];
    const userPrefLevel = activeUser.preferredLevel || 'Any';

    // Only recommend tracks AFTER the student explicitly tells us what they want
    let recommendations = [];
    if (userPrefCats.length > 0) {
      const recFilter = {
        isActive: true,
        category: { $in: userPrefCats },
      };
      if (userPrefLevel !== 'Any') {
        recFilter.level = userPrefLevel;
      }
      const matched = await Internship.find(recFilter)
        .select('title slug category duration level description')
        .limit(24)
        .lean();
      recommendations = matched.filter((i) => !enrolledIds.has(String(i._id))).slice(0, 6);
    }

    const leaderboard = await User.find({ isEmailVerified: true, referralCount: { $gt: 0 } })
      .select('name college referralCount referralCode')
      .sort({ referralCount: -1 })
      .limit(5)
      .lean();

    return res.json({
      user: activeUser,
      coinAwardedToday: Boolean(coinResult.awarded),
      enrollments,
      payments: payments.map(sanitizePaymentForStudent),
      certificates: certificates.map(sanitizeCertificateForStudent),
      notifications,
      bookmarks,
      recommendations,
      categories: Internship.CATEGORIES,
      leaderboard,
    });
  } catch (err) {
    return next(err);
  }
});

const preferencesSchema = z.object({
  preferredCategories: z
    .array(z.enum(Internship.CATEGORIES))
    .max(12, 'Select up to 12 domains'),
  preferredLevel: z.enum(['Any', 'Beginner', 'Intermediate', 'Advanced']).default('Any'),
});

router.put('/preferences', validateBody(preferencesSchema), async (req, res, next) => {
  try {
    const { preferredCategories, preferredLevel } = req.validatedBody;
    const uniqueCats = Array.from(new Set(preferredCategories));
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { preferredCategories: uniqueCats, preferredLevel },
      { new: true }
    ).select('-passwordHash -otpCodeHash -resetTokenHash');
    return res.json({
      message: uniqueCats.length
        ? 'Your learning goals are saved! Here are your personalized matches.'
        : 'Recommendations cleared. Pick domains whenever you want suggestions.',
      user,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/bookmarks', async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('bookmarks').lean();
    const bookmarkIds = (user?.bookmarks || []).map((id) => String(id));
    return res.json({ bookmarkIds });
  } catch (err) {
    return next(err);
  }
});

router.post('/bookmarks/:internshipId', async (req, res, next) => {
  try {
    const internship = await Internship.findOne({ _id: req.params.internshipId, isActive: true }).select('_id');
    if (!internship) {
      return res.status(404).json({ error: 'Internship not found.' });
    }

    const user = await User.findById(req.user._id);
    const idStr = String(internship._id);
    const current = (user.bookmarks || []).map((b) => String(b));
    const exists = current.includes(idStr);

    if (exists) {
      user.bookmarks = user.bookmarks.filter((b) => String(b) !== idStr);
    } else {
      user.bookmarks = [...(user.bookmarks || []), internship._id];
    }
    await user.save();

    return res.json({
      bookmarked: !exists,
      bookmarkIds: user.bookmarks.map((b) => String(b)),
      message: !exists ? 'Saved to your wishlist.' : 'Removed from your wishlist.',
    });
  } catch (err) {
    return next(err);
  }
});

const enrollSchema = z.object({
  internshipId: z.string().min(10, 'Valid internshipId is required'),
  consentAccepted: z.literal(true, {
    errorMap: () => ({ message: 'Please accept the enrollment terms & privacy consent.' }),
  }),
  offerEmailConsent: z.boolean().optional().default(true),
  originalWorkConfirmed: z.literal(true, {
    errorMap: () => ({ message: 'Please confirm you will submit original GitHub projects.' }),
  }),
});

router.post('/enroll', validateBody(enrollSchema), async (req, res, next) => {
  try {
    const { internshipId, offerEmailConsent } = req.validatedBody;
    const internship = await Internship.findOne({ _id: internshipId, isActive: true });
    if (!internship) {
      return res.status(404).json({ error: 'Internship not found or inactive.' });
    }

    const existing = await Enrollment.findOne({
      studentId: req.user._id,
      internshipId: internship._id,
    });
    if (existing) {
      return res.status(409).json({
        error: 'You are already enrolled in this internship.',
        enrollmentId: existing._id,
      });
    }

    const enrollment = await Enrollment.create({
      studentId: req.user._id,
      internshipId: internship._id,
      consentAcceptedAt: new Date(),
      offerEmailConsent: Boolean(offerEmailConsent),
      originalWorkConfirmed: true,
      phases: [
        { phaseNumber: 1, status: 'Unlocked' },
        { phaseNumber: 2, status: 'Locked' },
        { phaseNumber: 3, status: 'Locked' },
      ],
    });

    await Notification.create({
      userId: req.user._id,
      title: 'Enrolled in Internship',
      message: `You enrolled in ${internship.title}. Phase 1 is unlocked and your Offer Letter PDF has been emailed once to ${req.user.email}.`,
      type: 'info',
    });

    // Atomically send the Offer Letter PDF with a warm greeting message ONCE per enrollment
    try {
      const claimed = await Enrollment.findOneAndUpdate(
        { _id: enrollment._id, offerLetterEmailSentAt: null },
        { $set: { offerLetterEmailSentAt: new Date() } },
        { new: true }
      );
      if (claimed) {
        const settings = await Settings.getGlobal();
        const offerRefId = `QRX-OFFER-${String(enrollment._id).slice(-8).toUpperCase()}`;
        const pdfBuffer = await generateOfferLetterPdfBuffer({
          studentName: req.user.name,
          studentEmail: req.user.email,
          college: req.user.college,
          internshipTitle: internship.title,
          category: internship.category,
          duration: internship.duration || '4 Weeks',
          enrolledAt: enrollment.createdAt,
          offerRefId,
          contactEmail: settings.contactEmail,
          signaturePath: settings.signaturePath,
          signatoryName: settings.signatoryName,
          signatoryTitle: settings.signatoryTitle,
        });

        const workspaceUrl = `${env.frontendUrl.replace(/\/$/, '')}/dashboard/enrollments/${enrollment._id}`;
        const emailRes = await sendEmail({
          to: req.user.email,
          subject: `Your Qorvexa Offer Letter — ${internship.title}`,
          html: renderEmailTemplate({
            badge: 'Offer Letter',
            title: `Welcome aboard, ${req.user.name}!`,
            intro: `You’re officially enrolled in <strong>${escapeHtml(internship.title)}</strong>. Your signed Offer Letter PDF is attached below.`,
            metaRows: [
              { label: 'Track', value: internship.title },
              { label: 'Domain', value: internship.category },
              { label: 'Reference ID', value: offerRefId },
            ],
            ctaLabel: 'Start Phase 1 →',
            ctaUrl: workspaceUrl,
            note: 'Submit your public GitHub link for each phase to unlock your verified QR certificate.',
          }),
          attachments: [
            {
              filename: `Qorvexa-Offer-Letter-${offerRefId}.pdf`,
              content: pdfBuffer,
              contentType: 'application/pdf',
            },
          ],
        });

        if (!emailRes.sent) {
          await Enrollment.findByIdAndUpdate(enrollment._id, {
            $set: { offerLetterEmailSentAt: null },
          });
        }
      }
    } catch (mailErr) {
      console.error('[Offer Letter Email Error]:', mailErr.message);
      await Enrollment.findByIdAndUpdate(enrollment._id, {
        $set: { offerLetterEmailSentAt: null },
      }).catch(() => {});
    }

    return res.status(201).json({
      message: 'Enrolled successfully! Phase 1 is unlocked and your Offer Letter PDF has been emailed.',
      enrollment,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/enrollments/:id', async (req, res, next) => {
  try {
    const enrollment = await Enrollment.findOne({
      _id: req.params.id,
      studentId: req.user._id,
    })
      .populate('internshipId')
      .lean();

    if (!enrollment) {
      return res.status(404).json({ error: 'Enrollment not found.' });
    }

    const isAdminSession = await hasValidAdminCookie(req);
    if (isAdminSession && Array.isArray(enrollment.phases)) {
      enrollment.phases = enrollment.phases.map((p) =>
        p.status === 'Locked' ? { ...p, status: 'Unlocked' } : p
      );
      enrollment.adminUnlocked = true;
    }

    const [payment, certificate, settings] = await Promise.all([
      Payment.findOne({ enrollmentId: enrollment._id }).sort({ createdAt: -1 }).lean(),
      Certificate.findOne({ enrollmentId: enrollment._id, status: 'Valid' }).lean(),
      Settings.getGlobal(),
    ]);

    const baseFeeInr = enrollment.internshipId?.feeInr ?? settings.feeInr;
    const festivalDiscount = calculateDiscountedFee(baseFeeInr, settings);

    return res.json({
      enrollment,
      payment: sanitizePaymentForStudent(payment),
      certificate: sanitizeCertificateForStudent(certificate),
      manualReview: settings.manualReview,
      feeInr: festivalDiscount.finalFee,
      baseFeeInr: festivalDiscount.baseFee,
      festivalDiscount,
      upiId: settings.upiId,
      upiQrUrl: settings.upiQrPath ? `/uploads/${settings.upiQrPath}` : '',
      razorpayEnabled: Boolean(settings.razorpayEnabled),
      razorpayKeysConfigured: Boolean(env.razorpay.keyId && env.razorpay.keySecret),
      razorpayKeyId: settings.razorpayEnabled ? env.razorpay.keyId || '' : '',
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/enrollments/:id/phases/:phaseNumber', async (req, res, next) => {
  try {
    const phaseNumber = Number(req.params.phaseNumber);
    if (![1, 2, 3].includes(phaseNumber)) {
      return res.status(400).json({ error: 'Phase number must be 1, 2, or 3.' });
    }

    const enrollment = await Enrollment.findOne({
      _id: req.params.id,
      studentId: req.user._id,
    })
      .populate('internshipId')
      .lean();

    if (!enrollment) {
      return res.status(404).json({ error: 'Enrollment not found.' });
    }

    const isAdminSession = await hasValidAdminCookie(req);
    const phaseProgress = enrollment.phases.find((p) => p.phaseNumber === phaseNumber);
    if (!phaseProgress || (phaseProgress.status === 'Locked' && !isAdminSession)) {
      return res.status(403).json({
        error: `Phase ${phaseNumber} is locked. You must pass Phase ${phaseNumber - 1} first.`,
      });
    }
    const effectiveProgress =
      isAdminSession && phaseProgress.status === 'Locked'
        ? { ...phaseProgress, status: 'Unlocked' }
        : phaseProgress;

    const phaseDef = enrollment.internshipId.phases.find((p) => p.phaseNumber === phaseNumber);
    return res.json({
      phase: phaseDef,
      progress: effectiveProgress,
      allPhasesPassed: enrollment.allPhasesPassed,
    });
  } catch (err) {
    return next(err);
  }
});

const submitPhaseSchema = z.object({
  githubUrl: z.string().url('Valid GitHub URL is required'),
});

router.post(
  '/enrollments/:id/phases/:phaseNumber/submit',
  validateBody(submitPhaseSchema),
  async (req, res, next) => {
    try {
      const phaseNumber = Number(req.params.phaseNumber);
      if (![1, 2, 3].includes(phaseNumber)) {
        return res.status(400).json({ error: 'Phase number must be 1, 2, or 3.' });
      }

      const parsedGithub = validateGitHubRepoUrl(req.validatedBody.githubUrl);
      if (!parsedGithub) {
        return res.status(400).json({
          error: 'Invalid GitHub URL. Provide a valid repository URL like https://github.com/username/repo.',
        });
      }

      const settings = await Settings.getGlobal();
      if (settings.autoInspect || settings.manualReview) {
        const repoCheck = await verifyGitHubRepoExists(parsedGithub.owner, parsedGithub.repo);
        if (!repoCheck.ok) {
          return res.status(400).json({
            error: repoCheck.reason || 'GitHub repository not found or is private.',
          });
        }
      }
      const cleanGithubUrl = parsedGithub.url;

      const enrollment = await Enrollment.findOne({
        _id: req.params.id,
        studentId: req.user._id,
      }).populate('internshipId', 'title feeInr');

      if (!enrollment) {
        return res.status(404).json({ error: 'Enrollment not found.' });
      }

      const isAdminSession = await hasValidAdminCookie(req);
      const phaseIdx = enrollment.phases.findIndex((p) => p.phaseNumber === phaseNumber);
      const phase = enrollment.phases[phaseIdx];

      if (!phase || (phase.status === 'Locked' && !isAdminSession)) {
        return res.status(403).json({
          error: `Phase ${phaseNumber} is locked. Complete Phase ${phaseNumber - 1} first.`,
        });
      }

      if (phase.status === 'Passed') {
        return res.status(400).json({ error: `Phase ${phaseNumber} has already passed.` });
      }

      phase.githubUrl = cleanGithubUrl;
      phase.submittedAt = new Date();
      phase.adminComment = '';

      let message = '';
      if (settings.manualReview) {
        phase.status = 'Pending Review';
        message = `Phase ${phaseNumber} submitted for admin review.`;
      } else {
        phase.status = 'Passed';
        phase.reviewedAt = new Date();
        if (phaseNumber < 3) {
          const nextPhase = enrollment.phases.find((p) => p.phaseNumber === phaseNumber + 1);
          if (nextPhase && nextPhase.status === 'Locked') {
            nextPhase.status = 'Unlocked';
          }
          message = `Phase ${phaseNumber} passed! Phase ${phaseNumber + 1} is now unlocked.`;
        } else {
          enrollment.allPhasesPassed = true;
          enrollment.status = 'Completed';
          enrollment.completedAt = new Date();
          message = 'All 3 phases passed! The Certificate Payment page is now unlocked.';
        }
      }

      await enrollment.save();

      await Notification.create({
        userId: req.user._id,
        title: `Phase ${phaseNumber} ${phase.status}`,
        message: `${enrollment.internshipId.title}: ${message}`,
        type: phase.status === 'Passed' ? 'success' : 'info',
      });

      return res.json({ message, enrollment });
    } catch (err) {
      return next(err);
    }
  }
);

const paymentSchema = z.object({
  utr: z.string().regex(/^\d{12}$/, 'UTR must be exactly 12 digits'),
  paymentConsentAccepted: z.literal(true, {
    errorMap: () => ({ message: 'Please accept the Terms, Refund Policy & Privacy Policy before submitting payment.' }),
  }),
});

router.post(
  '/enrollments/:id/payment',
  utrLimiter,
  validateBody(paymentSchema),
  async (req, res, next) => {
    try {
      const enrollment = await Enrollment.findOne({
        _id: req.params.id,
        studentId: req.user._id,
      }).populate('internshipId', 'title feeInr');

      if (!enrollment) {
        return res.status(404).json({ error: 'Enrollment not found.' });
      }

      if (!enrollment.allPhasesPassed) {
        return res.status(403).json({
          error: 'Payment is locked. You must pass all 3 project phases first.',
        });
      }

      const payment = await createManualUpiPayment({
        enrollment,
        student: req.user,
        utr: req.validatedBody.utr,
      });
      payment.termsAcceptedAt = new Date();
      await payment.save().catch(() => {});

      await Notification.create({
        userId: req.user._id,
        title: 'Payment Submitted (Pending)',
        message: `UTR ${payment.utr} for ${enrollment.internshipId.title} (Rs ${payment.amount}) is pending admin verification.`,
        type: 'info',
      });

      await sendEmail({
        to: req.user.email,
        subject: `Payment received (UTR: ${payment.utr})`,
        html: renderEmailTemplate({
          badge: 'Payment Pending',
          title: 'We received your UTR',
          greeting: `Hi ${req.user.name},`,
          intro: `Your UPI payment for <strong>${escapeHtml(enrollment.internshipId.title)}</strong> is queued for verification.`,
          metaRows: [
            { label: 'UTR Number', value: payment.utr },
            { label: 'Amount', value: `Rs ${payment.amount}` },
            { label: 'Status', value: 'Pending Verification' },
          ],
          note: 'Once verified, your QR-verified certificate PDF will be emailed automatically.',
        }),
      });

      return res.status(201).json({
        message: 'Payment UTR submitted and is pending manual verification.',
        payment: sanitizePaymentForStudent(payment),
      });
    } catch (err) {
      return next(err);
    }
  }
);

const razorpayOrderSchema = z.object({
  paymentConsentAccepted: z.literal(true, {
    errorMap: () => ({ message: 'Please accept the Terms, Refund Policy & Privacy Policy before paying.' }),
  }),
});

router.post(
  '/enrollments/:id/razorpay/order',
  paymentOrderLimiter,
  validateBody(razorpayOrderSchema),
  async (req, res, next) => {
  try {
    const enrollment = await Enrollment.findOne({
      _id: req.params.id,
      studentId: req.user._id,
    }).populate('internshipId', 'title feeInr');

    if (!enrollment) {
      return res.status(404).json({ error: 'Enrollment not found.' });
    }

    const isAdminSession = await hasValidAdminCookie(req);
    if (isAdminSession && Array.isArray(enrollment.phases)) {
      enrollment.phases = enrollment.phases.map((p) =>
        p.status === 'Locked' ? { ...p, status: 'Unlocked' } : p
      );
      enrollment.adminUnlocked = true;
    }
    if (!enrollment.allPhasesPassed) {
      return res.status(403).json({
        error: 'Payment is locked. You must pass all 3 project phases first.',
      });
    }

    const settings = await Settings.getGlobal();
    if (!settings.razorpayEnabled) {
      return res.status(403).json({
        error: 'Online Razorpay checkout is currently disabled by the administrator. Please use manual UPI QR payment.',
      });
    }

    const result = await createRazorpayOrder({ enrollment, student: req.user });
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
});

const razorpayVerifySchema = z.object({
  razorpay_order_id: z.string().min(5),
  razorpay_payment_id: z.string().min(5),
  razorpay_signature: z.string().min(10),
});

router.post(
  '/enrollments/:id/razorpay/verify',
  validateBody(razorpayVerifySchema),
  async (req, res, next) => {
    try {
      const enrollment = await Enrollment.findOne({
        _id: req.params.id,
        studentId: req.user._id,
      }).populate('internshipId');

      if (!enrollment) {
        return res.status(404).json({ error: 'Enrollment not found.' });
      }
      if (!enrollment.allPhasesPassed) {
        return res.status(403).json({ error: 'All 3 phases must pass first.' });
      }

      const result = await verifyRazorpayPayment({
        enrollment,
        student: req.user,
        razorpayOrderId: req.validatedBody.razorpay_order_id,
        razorpayPaymentId: req.validatedBody.razorpay_payment_id,
        razorpaySignature: req.validatedBody.razorpay_signature,
      });

      return res.json({
        message: 'Razorpay payment verified and certificate issued!',
        payment: sanitizePaymentForStudent(result.payment),
        certificate: sanitizeCertificateForStudent(result.certificate),
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/enrollments/:id/offer-letter', async (req, res, next) => {
  let claimedId = null;
  try {
    const existing = await Enrollment.findOne({
      _id: req.params.id,
      studentId: req.user._id,
    }).select('_id offerLetterDownloadedAt').lean();

    if (!existing) {
      return res.status(404).json({ error: 'Enrollment not found.' });
    }
    if (existing.offerLetterDownloadedAt) {
      return res.status(403).json({
        error: 'Offer letter has already been downloaded once for this internship.',
        alreadyDownloaded: true,
      });
    }

    // Atomic single-use claim prevents concurrent double downloads
    const enrollment = await Enrollment.findOneAndUpdate(
      { _id: req.params.id, studentId: req.user._id, offerLetterDownloadedAt: null },
      { $set: { offerLetterDownloadedAt: new Date() } },
      { new: true }
    )
      .populate('internshipId', 'title category duration')
      .lean();

    if (!enrollment) {
      return res.status(403).json({
        error: 'Offer letter has already been downloaded once for this internship.',
        alreadyDownloaded: true,
      });
    }
    claimedId = enrollment._id;

    const settings = await Settings.getGlobal();
    const offerRefId = `QRX-OFFER-${String(enrollment._id).slice(-8).toUpperCase()}`;
    const pdfBuffer = await generateOfferLetterPdfBuffer({
      studentName: req.user.name,
      studentEmail: req.user.email,
      college: req.user.college,
      internshipTitle: enrollment.internshipId?.title || 'Virtual Internship',
      category: enrollment.internshipId?.category || 'Technology',
      duration: enrollment.internshipId?.duration || '4 Weeks',
      enrolledAt: enrollment.createdAt,
      offerRefId,
      contactEmail: settings.contactEmail,
      signaturePath: settings.signaturePath,
      signatoryName: settings.signatoryName,
      signatoryTitle: settings.signatoryTitle,
    });

    await Notification.create({
      userId: req.user._id,
      title: 'Offer Letter Downloaded',
      message: `Your one-time Offer Letter PDF (${offerRefId}) for ${enrollment.internshipId?.title || 'your internship'} has been downloaded.`,
      type: 'info',
    }).catch(() => {});

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="Qorvexa-Offer-Letter-${offerRefId}.pdf"`
    );
    return res.send(pdfBuffer);
  } catch (err) {
    if (claimedId) {
      await Enrollment.findByIdAndUpdate(claimedId, {
        $set: { offerLetterDownloadedAt: null },
      }).catch(() => {});
    }
    return next(err);
  }
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(100),
});

router.post('/change-password', validateBody(changePasswordSchema), async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.validatedBody;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ error: 'Student not found.' });

    const ok = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    setStudentCookie(res, user._id.toString(), user.tokenVersion);
    return res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    return next(err);
  }
});

router.post('/enrollments/:id/claim-streak-reward', paymentOrderLimiter, async (req, res, next) => {
  let claimedUser = null;
  try {
    const enrollment = await Enrollment.findOne({
      _id: req.params.id,
      studentId: req.user._id,
    }).populate('internshipId');

    if (!enrollment) return res.status(404).json({ error: 'Enrollment not found.' });
    if (!enrollment.allPhasesPassed) {
      return res.status(400).json({ error: 'Complete all 3 phases first before claiming your free certificate.' });
    }

    // Atomic single-use claim prevents concurrent double redemption
    claimedUser = await User.findOneAndUpdate(
      { _id: req.user._id, freeRewardUnlocked: true, freeRewardUsed: { $ne: true } },
      { $set: { freeRewardUsed: true } },
      { new: true }
    );
    if (!claimedUser) {
      return res.status(403).json({
        error: '340-day continuous login reward is not available or has already been claimed.',
      });
    }

    const { certificate } = await issueCertificate({
      type: 'Complimentary',
      studentId: claimedUser._id,
      studentName: claimedUser.name,
      studentEmail: claimedUser.email,
      internship: enrollment.internshipId,
      enrollmentId: enrollment._id,
      startDate: enrollment.enrolledAt || enrollment.createdAt,
      completionDate: enrollment.completedAt || new Date(),
      reasonNote: '340-Day Continuous Login Coin Reward',
    });

    return res.json({
      message: '340-Day Streak Reward claimed! Your free verified certificate is ready.',
      certificate: sanitizeCertificateForStudent(certificate),
    });
  } catch (err) {
    if (claimedUser) {
      await User.findByIdAndUpdate(claimedUser._id, {
        $set: { freeRewardUsed: false },
      }).catch(() => {});
    }
    return next(err);
  }
});

router.get('/payments/:id/receipt', async (req, res, next) => {
  try {
    const payment = await Payment.findOne({
      _id: req.params.id,
      studentId: req.user._id,
      status: { $in: ['Verified', 'Certificate Issued'] },
    })
      .populate('internshipId', 'title')
      .lean();

    if (!payment) {
      return res.status(404).json({ error: 'Verified payment receipt not found.' });
    }

    const pdfBuffer = await generateReceiptPdfBuffer({
      receiptId: `RCPT-${String(payment._id).slice(-8).toUpperCase()}`,
      studentName: req.user.name,
      studentEmail: req.user.email,
      internshipTitle: payment.internshipId?.title || 'Virtual Internship',
      amount: payment.amount,
      gateway: payment.gateway || 'Manual UPI',
      referenceId: payment.razorpayPaymentId || payment.utr || String(payment._id),
      paidAt: payment.verifiedAt || payment.createdAt,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="Qorvexa-Receipt-${String(payment._id).slice(-6)}.pdf"`
    );
    return res.send(pdfBuffer);
  } catch (err) {
    return next(err);
  }
});

router.get('/certificates/:id/download', async (req, res, next) => {
  try {
    const cert = await Certificate.findOne({
      _id: req.params.id,
      $or: [
        { studentId: req.user._id },
        { studentId: null, studentEmail: req.user.email },
      ],
    });

    if (!cert) {
      return res.status(404).json({ error: 'Certificate not found.' });
    }

    if (cert.status !== 'Valid') {
      return res.status(403).json({ error: 'This certificate has been revoked and cannot be downloaded.' });
    }

    const settings = await Settings.getGlobal();
    const pdfBuffer = await generateCertificatePdfBuffer(cert, settings);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${cert.certificateNumber}.pdf"`);
    return res.send(pdfBuffer);
  } catch (err) {
    return next(err);
  }
});

router.post('/notifications/read', async (req, res, next) => {
  try {
    await Notification.updateMany({ userId: req.user._id, isRead: false }, { isRead: true });
    return res.json({ message: 'Notifications marked as read.' });
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/email-preferences',
  validateBody(z.object({ emailOptOut: z.boolean() })),
  async (req, res, next) => {
    try {
      await User.findByIdAndUpdate(req.user._id, {
        $set: { emailOptOut: Boolean(req.validatedBody.emailOptOut) },
      });
      return res.json({
        message: req.validatedBody.emailOptOut
          ? 'You have unsubscribed from optional Qorvexa announcement emails.'
          : 'Optional announcement emails re-enabled.',
        emailOptOut: Boolean(req.validatedBody.emailOptOut),
      });
    } catch (err) {
      return next(err);
    }
  }
);

// Self-service Right to Erasure / Delete Account
const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Current password is required to delete your account.'),
  confirmDelete: z.literal(true, {
    errorMap: () => ({ message: 'Please check the confirmation box to permanently delete your account.' }),
  }),
});

router.delete('/account', validateBody(deleteAccountSchema), async (req, res, next) => {
  try {
    const { password } = req.validatedBody;
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ error: 'Account not found.' });
    }
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Incorrect password. Account was not deleted.' });
    }

    const userEmail = user.email;
    const userName = user.name;
    const userId = user._id;

    await Promise.all([
      Notification.deleteMany({ userId }),
      Enrollment.deleteMany({ studentId: userId, status: { $ne: 'Completed' } }),
      Payment.updateMany({ studentId: userId }, { $set: { studentId: null } }),
      Certificate.updateMany({ studentId: userId }, { $set: { studentId: null, studentEmail: '' } }),
      User.deleteOne({ _id: userId }),
    ]);

    res.clearCookie('qorvexa_student_token', { path: '/' });

    sendEmail({
      to: userEmail,
      subject: 'Your Qorvexa account has been deleted',
      html: renderEmailTemplate({
        badge: 'Account Deleted',
        title: 'Your data has been erased',
        greeting: `Hi ${userName},`,
        intro: 'As requested, your Qorvexa student account and personal profile data have been permanently deleted.',
        note: 'If you did not request this, please contact support immediately.',
      }),
    }).catch(() => {});

    return res.json({ message: 'Your account and personal data have been permanently deleted.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
