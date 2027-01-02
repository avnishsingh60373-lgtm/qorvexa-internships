'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '../../lib/api';
import { showToast } from '../../components/Toast';
import { BounceLoader } from '../../components/MotionPrimitives';

function getTodayIst() {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

async function sendAppStreakNotification(streak, coins) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  const today = getTodayIst();
  try {
    if (localStorage.getItem('qrx_streak_notified_date') === today) return;
    localStorage.setItem('qrx_streak_notified_date', today);
  } catch {
    return;
  }

  const title = `Qorvexa Streak: ${streak}/340 Days`;
  const body = `+1 daily coin earned! You now have ${coins} coins.`;
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: '/q-logo.png',
          badge: '/icon.svg?v=3',
          tag: `qrx-streak-${today}`,
          data: { url: '/vault' },
        });
        return;
      }
    }
    new Notification(title, { body, icon: '/q-logo.png', tag: `qrx-streak-${today}` });
  } catch {
    // ignore browser notification restrictions
  }
}

export default function VaultPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loggedOut, setLoggedOut] = useState(false);
  const [claimingId, setClaimingId] = useState('');

  async function loadVault() {
    setLoading(true);
    try {
      const res = await apiFetch('/student/dashboard');
      setData(res);
      setLoggedOut(false);
      if (res?.user?.loginStreak) {
        sendAppStreakNotification(res.user.loginStreak, res.user.coins || 0);
      }
    } catch {
      setLoggedOut(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadVault();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[calc(100dvh-10rem)] flex items-center justify-center px-4">
        <BounceLoader label="Opening your Qorvexa Vault..." />
      </div>
    );
  }

  if (loggedOut || !data) {
    return (
      <div className="max-w-2xl mx-auto relative overflow-hidden qrx-tidewell-hero text-white border border-white/15 rounded-3xl p-8 text-center space-y-4 shadow-xl qrx-ent-zoom-up">
        <div className="pointer-events-none absolute inset-0 qrx-fluted-glass qrx-fluted-flow-1 opacity-80" />
        <div className="relative space-y-4">
          <span className="inline-block text-xs font-bold uppercase tracking-wider qrx-glass-pill text-orange-200 px-3 py-1 rounded-full qrx-coral-glow-2">
            Qorvexa Coin Vault
          </span>
          <h1 className="text-3xl font-extrabold text-white qrx-text-track-1">Earn 1 Coin Every Day</h1>
          <p className="text-sm text-slate-200 leading-relaxed">
            Log in once every day to collect coins and build your continuous streak. Reach{' '}
            <strong className="text-white">340 continuous days</strong> to unlock a{' '}
            <strong className="text-white">FREE Internship + Verified Certificate</strong>!
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/login"
              className="qrx-btn-coral px-6 py-2.5 rounded-full text-sm font-semibold"
            >
              Login to Open Vault
            </Link>
            <Link
              href="/register"
              className="qrx-glass-pill text-white px-5 py-2.5 rounded-full text-sm font-semibold hover:bg-white/15"
            >
              Register
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { user, enrollments = [] } = data;
  const streak = user.loginStreak || 0;
  const coins = user.coins || 0;
  const pct = Math.min(100, Math.round((streak / 340) * 100));
  const completedEnrollments = enrollments.filter((e) => e.allPhasesPassed);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="relative overflow-hidden rounded-2xl p-7 text-white shadow-xl border border-white/15 qrx-tidewell-hero qrx-iris-in-2">
        <div className="pointer-events-none absolute inset-0 qrx-fluted-glass qrx-glass-shimmer-3 opacity-80" />
        <div className="relative">
          <span className="inline-block text-xs font-semibold uppercase tracking-wider qrx-glass-pill qrx-gold-foil-1 px-3 py-1 rounded-full mb-3">
            Qorvexa Coin Vault
          </span>
          <h1 className="text-3xl font-extrabold qrx-text-track-1">Your Coins &amp; 340-Day Streak</h1>
          <p className="text-sm text-slate-200 mt-1">
            Log in daily to earn 1 coin. 340 continuous days unlocks 1 FREE Internship + Verified Certificate.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-amber-200 rounded-xl p-5 shadow-xs qrx-card-interactive qrx-stu-streak-glow-1 qrx-card-rise-3d-1">
          <p className="text-xs font-bold uppercase text-amber-800">Total Coins</p>
          <p className="text-4xl font-extrabold text-amber-600 mt-2 qrx-gold-foil-2">{coins}</p>
          <p className="text-xs text-slate-500 mt-1">+1 coin awarded on first login each day</p>
        </div>
        <div className="bg-white border border-cyan-200 rounded-xl p-5 shadow-xs qrx-card-interactive qrx-cyan-orbit-5 qrx-card-rise-3d-2">
          <p className="text-xs font-bold uppercase text-cyan-800">Continuous Streak</p>
          <p className="text-4xl font-extrabold text-cyan-700 mt-2">
            {streak} <span className="text-base font-semibold text-slate-500">/ 340 days</span>
          </p>
          <div className="w-full h-2.5 bg-cyan-50 rounded-full overflow-hidden border border-cyan-100 mt-3">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-cyan-600 rounded-full qrx-stu-progress-flow-3"
              style={{ width: `${Math.max(streak ? 3 : 0, pct)}%` }}
            />
          </div>
        </div>
        <div className="bg-white border border-emerald-200 rounded-xl p-5 shadow-xs flex flex-col justify-between qrx-card-interactive qrx-stu-card-float-2 qrx-card-rise-3d-3">
          <div>
            <p className="text-xs font-bold uppercase text-emerald-800">340-Day Free Reward</p>
            <p className="text-lg font-extrabold text-[#0e2a33] mt-2">
              {user.freeRewardUsed
                ? 'Already Claimed'
                : user.freeRewardUnlocked
                  ? 'Unlocked!'
                  : `${Math.max(0, 340 - streak)} days remaining`}
            </p>
          </div>
          {typeof window !== 'undefined' && 'Notification' in window && Notification.permission !== 'granted' && (
            <button
              type="button"
              onClick={() =>
                Notification.requestPermission().then((p) => {
                  if (p === 'granted') {
                    showToast('App streak notifications enabled!');
                    sendAppStreakNotification(streak, coins);
                  }
                })
              }
              className="mt-3 text-xs bg-cyan-50 border border-cyan-200 text-cyan-800 px-3 py-1.5 rounded-lg font-semibold hover:bg-cyan-100 cursor-pointer"
            >
              Enable App Streak Alerts
            </button>
          )}
          <p className="text-[10px] text-slate-600 mt-2">
            Streak alerts are sent via in-app &amp; installed app notifications only (no daily emails).
          </p>
        </div>
      </div>

      {user.freeRewardUnlocked && !user.freeRewardUsed && (
        <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-5 space-y-3">
          <h2 className="text-base font-bold text-emerald-900">
            Claim Your Free Verified Certificate
          </h2>
          {completedEnrollments.length === 0 ? (
            <p className="text-xs text-emerald-800">
              Complete all 3 phases of any internship first, then return here to claim your free certificate!
            </p>
          ) : (
            <div className="space-y-2">
              {completedEnrollments.map((enr) => (
                <div key={enr._id} className="flex items-center justify-between bg-white border border-emerald-200 rounded-lg p-3 text-xs">
                  <span className="font-semibold text-[#0e2a33]">{enr.internshipId?.title}</span>
                  <button
                    type="button"
                    disabled={claimingId === enr._id}
                    onClick={async () => {
                      setClaimingId(enr._id);
                      try {
                        const res = await apiFetch(`/student/enrollments/${enr._id}/claim-streak-reward`, {
                          method: 'POST',
                        });
                        showToast(res.message || 'Certificate claimed!');
                        await loadVault();
                      } catch (e) {
                        showToast(e.message || 'Could not claim.');
                      } finally {
                        setClaimingId('');
                      }
                    }}
                    className="bg-emerald-600 text-white px-3 py-1.5 rounded font-semibold hover:bg-emerald-700 cursor-pointer"
                  >
                    {claimingId === enr._id ? 'Claiming...' : 'Claim Free Certificate'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
