const Notification = require('../models/Notification');
const env = require('../config/env');
const { sendEmail, escapeHtml, renderEmailTemplate } = require('../services/email');

const STREAK_TARGET = 340;

function getIstDateString(date = new Date()) {
  const istMs = date.getTime() + 5.5 * 60 * 60 * 1000;
  return new Date(istMs).toISOString().slice(0, 10);
}

async function awardDailyLoginCoin(userDoc) {
  if (!userDoc) return { awarded: false };
  const today = getIstDateString(new Date());
  if (userDoc.lastCoinDate === today) {
    return { awarded: false, coins: userDoc.coins || 0, loginStreak: userDoc.loginStreak || 0 };
  }

  const yesterday = getIstDateString(new Date(Date.now() - 24 * 60 * 60 * 1000));
  if (userDoc.lastCoinDate === yesterday) {
    userDoc.loginStreak = (userDoc.loginStreak || 0) + 1;
  } else {
    userDoc.loginStreak = 1;
  }

  const wasUnlocked = Boolean(userDoc.freeRewardUnlocked);
  userDoc.coins = (userDoc.coins || 0) + 1;
  userDoc.lastCoinDate = today;
  if (userDoc.loginStreak >= STREAK_TARGET) {
    userDoc.freeRewardUnlocked = true;
  }
  const unlockedNow = !wasUnlocked && Boolean(userDoc.freeRewardUnlocked);

  await userDoc.save();

  const unlockedMsg = userDoc.freeRewardUnlocked
    ? `Congratulations! You reached ${STREAK_TARGET} continuous days and unlocked a FREE Internship + Verified Certificate!`
    : `You earned +1 coin today! Current streak: ${userDoc.loginStreak}/${STREAK_TARGET} days (${userDoc.coins} total coins).`;

  // Always record an in-app / PWA notification (never burns daily Gmail quota)
  Notification.create({
    userId: userDoc._id,
    title: `Daily Streak: ${userDoc.loginStreak}/${STREAK_TARGET} Days`,
    message: unlockedMsg,
    type: unlockedNow ? 'success' : 'info',
  }).catch(() => {});

  // Send email ONLY once when the 340-day free certificate milestone is unlocked
  if (unlockedNow && userDoc.email) {
    sendEmail({
      to: userDoc.email,
      subject: `🎉 340-Day Streak Complete — Free Certificate Unlocked!`,
      html: renderEmailTemplate({
        badge: 'Milestone Unlocked',
        title: 'Free Certificate Unlocked!',
        greeting: `Hi ${userDoc.name},`,
        intro: escapeHtml(unlockedMsg),
        metaRows: [
          { label: 'Streak', value: `${userDoc.loginStreak} / ${STREAK_TARGET} days` },
          { label: 'Total Coins', value: String(userDoc.coins) },
        ],
        ctaLabel: 'Open Vault & Claim →',
        ctaUrl: `${env.frontendUrl.replace(/\/$/, '')}/vault`,
      }),
    }).catch(() => {});
  }

  return {
    awarded: true,
    coins: userDoc.coins,
    loginStreak: userDoc.loginStreak,
    freeRewardUnlocked: userDoc.freeRewardUnlocked,
    unlockedNow,
  };
}

module.exports = { awardDailyLoginCoin, getIstDateString, STREAK_TARGET };
