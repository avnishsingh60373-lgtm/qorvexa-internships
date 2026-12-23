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

  userDoc.coins = (userDoc.coins || 0) + 1;
  userDoc.lastCoinDate = today;
  if (userDoc.loginStreak >= 365) {
    userDoc.freeRewardUnlocked = true;
  }

  await userDoc.save();
  return {
    awarded: true,
    coins: userDoc.coins,
    loginStreak: userDoc.loginStreak,
    freeRewardUnlocked: userDoc.freeRewardUnlocked,
  };
}

module.exports = { awardDailyLoginCoin, getIstDateString };
