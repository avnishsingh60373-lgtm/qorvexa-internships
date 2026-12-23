const Enrollment = require('../models/Enrollment');
const Notification = require('../models/Notification');
const env = require('../config/env');
const { sendEmail } = require('./email');

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

async function runPhase1Reminders() {
  const cutoff = new Date(Date.now() - THREE_DAYS_MS);

  const dueEnrollments = await Enrollment.find({
    enrolledAt: { $lte: cutoff },
    phase1ReminderSentAt: null,
    phases: {
      $elemMatch: {
        phaseNumber: 1,
        status: 'Unlocked',
        githubUrl: '',
      },
    },
  })
    .populate('studentId', 'name email isEmailVerified')
    .populate('internshipId', 'title slug')
    .limit(50);

  let sentCount = 0;

  for (const enr of dueEnrollments) {
    const student = enr.studentId;
    const internship = enr.internshipId;
    if (!student || !student.email || !student.isEmailVerified || !internship) {
      continue;
    }

    const workspaceUrl = `${env.frontendUrl.replace(/\/$/, '')}/dashboard/enrollments/${enr._id}`;
    await sendEmail({
      to: student.email,
      subject: `Reminder: Start Phase 1 for ${internship.title}`,
      html: `
        <p>Hello ${student.name},</p>
        <p>You enrolled in <strong>${internship.title}</strong> 3 days ago, and Phase 1 is ready for your submission.</p>
        <p>Watch the Hindi or English tutorial video in your workspace and submit your public GitHub repository to unlock Phase 2:</p>
        <p><a href="${workspaceUrl}">${workspaceUrl}</a></p>
        <p>— Qorvexa Internships</p>
      `,
    });

    await Notification.create({
      userId: student._id,
      title: 'Phase 1 Reminder',
      message: `Complete and submit Phase 1 for ${internship.title} to unlock Phase 2.`,
      type: 'info',
    });

    enr.phase1ReminderSentAt = new Date();
    await enr.save();
    sentCount += 1;
  }

  return { checked: dueEnrollments.length, sent: sentCount };
}

function startReminderScheduler() {
  const ONE_HOUR_MS = 60 * 60 * 1000;
  const timer = setInterval(() => {
    runPhase1Reminders().catch((err) => {
      console.error('Phase 1 reminder scheduler error:', err.message);
    });
  }, ONE_HOUR_MS);
  if (typeof timer.unref === 'function') {
    timer.unref();
  }
  return timer;
}

module.exports = { runPhase1Reminders, startReminderScheduler };
