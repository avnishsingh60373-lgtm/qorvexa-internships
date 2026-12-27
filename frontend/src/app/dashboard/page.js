'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch, API_BASE } from '../../lib/api';
import { showToast } from '../../components/Toast';
import { DashboardSkeleton } from '../../components/Skeleton';
import PasswordInput from '../../components/PasswordInput';

export default function StudentDashboardPage() {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState({ name: '', phone: '', college: '' });
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [copiedCert, setCopiedCert] = useState('');
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

  async function handleChangePassword(e) {
    e.preventDefault();
    setPwErr('');
    setPwMsg('');
    try {
      const res = await apiFetch('/student/change-password', {
        method: 'POST',
        body: JSON.stringify(pwForm),
      });
      setPwMsg(res.message || 'Password updated.');
      setPwForm({ currentPassword: '', newPassword: '' });
      showToast('Password updated!');
    } catch (e2) {
      setPwErr(e2.message);
    }
  }

  async function loadDashboard() {
    try {
      const res = await apiFetch('/student/dashboard');
      setData(res);
      if (res?.coinAwardedToday && typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        new Notification(`Qorvexa Streak: ${res.user?.loginStreak || 1}/340 Days`, {
          body: 'You earned +1 daily login coin today!',
          icon: '/icon.svg',
        });
      }
      setProfile({
        name: res.user.name || '',
        phone: res.user.phone || '',
        college: res.user.college || '',
      });
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        router.replace('/login?next=/dashboard');
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleProfileSave(e) {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    try {
      const res = await apiFetch('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(profile),
      });
      setProfileMsg(res.message);
      loadDashboard();
    } catch (err) {
      setProfileErr(err.message);
    }
  }

  async function markNotificationsRead() {
    await apiFetch('/student/notifications/read', { method: 'POST' });
    loadDashboard();
  }

  if (loading) return <DashboardSkeleton />;
  if (!data) return null;

  const { user, enrollments, payments, certificates, notifications, bookmarks = [], recommendations = [], leaderboard = [] } = data;
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const passedPhasesCount = enrollments.reduce(
    (sum, e) =>
      sum +
      (e.phase1?.status === 'passed' ? 1 : 0) +
      (e.phase2?.status === 'passed' ? 1 : 0) +
      (e.phase3?.status === 'passed' ? 1 : 0),
    0
  );

  const badges = [
    { id: 'first-step', label: 'First Step', desc: 'Enrolled in a track', unlocked: enrollments.length >= 1, icon: '🚀' },
    { id: 'phase-1', label: 'Phase 1 Finisher', desc: 'Passed Phase 1', unlocked: enrollments.some((e) => e.phase1?.status === 'passed'), icon: '⚡' },
    { id: 'fast-builder', label: 'Fast Builder', desc: 'All 3 phases passed', unlocked: enrollments.some((e) => e.phase1?.status === 'passed' && e.phase2?.status === 'passed' && e.phase3?.status === 'passed'), icon: '🏆' },
    { id: 'graduate', label: 'Verified Graduate', desc: 'Earned a certificate', unlocked: certificates.length >= 1, icon: '🎓' },
    { id: 'ambassador', label: 'Campus Ambassador', desc: 'Referred 1+ student', unlocked: (user.referralCount || 0) >= 1, icon: '🌟' },
  ];

  function copyReferralLink() {
    if (!user.referralCode) return;
    const url = `${window.location.origin}/register?ref=${encodeURIComponent(user.referralCode)}`;
    navigator.clipboard?.writeText(url);
    showToast('Referral link copied to clipboard!');
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 qrx-fade-up">
        <div>
          <h1 className="text-2xl font-bold text-[#0a1526]">Welcome, {user.name}</h1>
          <p className="text-sm text-slate-600">
            {user.email} • {user.college}
          </p>
        </div>
        <Link
          href="/internships"
          className="qrx-btn-coral px-4 py-2 rounded-full text-sm font-semibold w-fit"
        >
          + Enroll in New Internship
        </Link>
      </div>

      {/* Daily Coins & 340-Day Streak Reward */}
      <div className="bg-gradient-to-r from-amber-50 via-white to-orange-50 border border-amber-200 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 qrx-card-interactive qrx-fade-up qrx-stagger-1">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300 px-2.5 py-0.5 rounded-full">
              Daily Login Coins: {user.coins || 0}
            </span>
            <span className="text-xs font-bold uppercase tracking-wider bg-cyan-100 text-cyan-900 border border-cyan-300 px-2.5 py-0.5 rounded-full">
              Streak: {user.loginStreak || 0} / 340 Days
            </span>
            {user.freeRewardUnlocked && !user.freeRewardUsed && (
              <span className="text-xs font-bold bg-emerald-600 text-white px-2.5 py-0.5 rounded-full">
                340-Day Free Certificate Unlocked!
              </span>
            )}
            {user.freeRewardUsed && (
              <span className="text-xs font-semibold bg-slate-200 text-slate-700 px-2.5 py-0.5 rounded-full">
                340-Day Reward Claimed
              </span>
            )}
          </div>
          <p className="text-xs text-slate-600">
            Log in once every day to earn 1 coin. Complete <strong>340 continuous days</strong> to unlock a <strong>FREE Internship + Verified Certificate</strong>!
          </p>
          {typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default' && (
            <button
              type="button"
              onClick={() => Notification.requestPermission().then((p) => p === 'granted' && showToast('App streak alerts enabled!'))}
              className="mt-1 text-[11px] font-semibold text-cyan-800 underline cursor-pointer"
            >
              Enable App Streak Notifications
            </button>
          )}
        </div>
        <div className="w-full md:w-64 space-y-1 shrink-0">
          <div className="flex justify-between text-[11px] font-semibold text-slate-600">
            <span>340-Day Goal</span>
            <span>{Math.min(100, Math.round(((user.loginStreak || 0) / 340) * 100))}%</span>
          </div>
          <div className="w-full h-2.5 bg-amber-100 rounded-full overflow-hidden border border-amber-200">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-cyan-600 rounded-full"
              style={{ width: `${Math.min(100, Math.max(user.loginStreak ? 2 : 0, Math.round(((user.loginStreak || 0) / 340) * 100)))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Milestone Badges & Campus Ambassador Referral Strip */}
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white border border-cyan-100 rounded-xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0e2a33]">Milestone Badges &amp; Progress</h2>
            <span className="text-xs font-semibold text-cyan-800 bg-cyan-50 border border-cyan-200 px-2.5 py-0.5 rounded-full">
              {passedPhasesCount} Phase{passedPhasesCount === 1 ? '' : 's'} Completed
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {badges.map((b) => (
              <div
                key={b.id}
                className={`rounded-lg border p-2.5 text-center transition ${
                  b.unlocked
                    ? 'bg-cyan-50/70 border-cyan-300 text-[#0e2a33]'
                    : 'bg-slate-50 border-slate-200 text-slate-400 opacity-70'
                }`}
              >
                <div className="text-xl mb-1">{b.icon}</div>
                <p className="text-xs font-semibold leading-tight">{b.label}</p>
                <p className="text-[10px] mt-0.5 leading-tight">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-gradient-to-br from-cyan-50 to-white border border-cyan-200 rounded-xl p-5 shadow-xs flex flex-col justify-between space-y-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-cyan-800">Campus Ambassador</p>
            <h2 className="text-base font-bold text-[#0e2a33] mt-0.5">Invite Classmates</h2>
            <p className="text-xs text-slate-600 mt-1">
              Share your referral code when classmates register.
            </p>
          </div>
          <div className="flex items-center justify-between bg-white border border-cyan-200 rounded-lg px-3 py-2">
            <div>
              <p className="text-[10px] uppercase text-slate-500 font-semibold">Your Code</p>
              <p className="font-mono text-sm font-bold text-cyan-900">{user.referralCode || 'QRX-PENDING'}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase text-slate-500 font-semibold">Referrals</p>
              <p className="text-sm font-bold text-emerald-700">{user.referralCount || 0}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={copyReferralLink}
              disabled={!user.referralCode}
              className="flex-1 bg-cyan-600 text-white py-2 rounded-lg text-xs font-semibold hover:bg-cyan-700 disabled:opacity-50 cursor-pointer"
            >
              Copy Referral
            </button>
            {user.referralCode && (
              <Link
                href={`/portfolio/${encodeURIComponent(user.referralCode)}`}
                className="flex-1 text-center bg-white border border-cyan-300 text-cyan-900 py-2 rounded-lg text-xs font-semibold hover:bg-cyan-50"
              >
                My Portfolio ↗
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Enrolled Internships */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold">My Enrolled Internships</h2>
        {enrollments.length === 0 ? (
          <div className="bg-white border border-cyan-100 rounded-xl p-6 text-sm text-slate-600 space-y-3 shadow-xs">
            <p>You have not enrolled in any internships yet.</p>
            <Link href="/internships" className="inline-flex items-center bg-cyan-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-cyan-700">
              Browse Internships →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {enrollments.map((enr) => {
              const payment = payments.find((p) => String(p.enrollmentId) === String(enr._id));
              return (
                <div key={enr._id} className="bg-white border border-cyan-100 rounded-xl p-5 space-y-3 shadow-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-medium bg-cyan-50 text-cyan-800 border border-cyan-200 px-2.5 py-0.5 rounded-full">
                        {enr.internshipId?.category}
                      </span>
                      <h3 className="font-bold text-base text-[#0e2a33] mt-1.5">{enr.internshipId?.title}</h3>
                    </div>
                    <span className="text-xs px-2.5 py-1 rounded-full bg-cyan-50 text-cyan-800 font-medium">
                      {enr.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    {enr.phases.map((p) => (
                      <div key={p.phaseNumber} className="border border-cyan-100 rounded-lg p-2">
                        <p className="font-semibold text-[#0e2a33]">Phase {p.phaseNumber}</p>
                        <p
                          className={
                            p.status === 'Passed'
                              ? 'text-green-700 font-medium'
                              : p.status === 'Rejected'
                              ? 'text-red-600 font-medium'
                              : p.status === 'Locked'
                              ? 'text-slate-400'
                              : 'text-cyan-700 font-medium'
                          }
                        >
                          {p.status}
                        </p>
                      </div>
                    ))}
                  </div>

                  {(() => {
                    const passedCount = (enr.phases || []).filter((p) => p.status === 'Passed').length;
                    const pct = Math.round((passedCount / 3) * 100);
                    return (
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] text-slate-500 font-medium">
                          <span>Progress ({passedCount}/3 phases)</span>
                          <span className="text-cyan-700 font-semibold">{pct}%</span>
                        </div>
                        <div className="w-full h-2 bg-cyan-50 rounded-full overflow-hidden border border-cyan-100">
                          <div
                            className="h-full bg-gradient-to-r from-cyan-500 to-teal-500 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })()}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-sm">
                    <span className="text-xs text-slate-500">
                      Payment: {payment ? `${payment.status} (UTR: ${payment.utr})` : enr.allPhasesPassed ? 'Unlocked' : 'Locked'}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`${API_BASE}/student/enrollments/${enr._id}/offer-letter`}
                        className="bg-cyan-50 border border-cyan-200 text-cyan-800 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-cyan-100"
                      >
                        Offer Letter PDF
                      </a>
                      {payment && ['Verified', 'Certificate Issued'].includes(payment.status) && (
                        <a
                          href={`${API_BASE}/student/payments/${payment._id}/receipt`}
                          className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-emerald-100"
                        >
                          Receipt PDF
                        </a>
                      )}
                      <Link
                        href={`/dashboard/enrollments/${enr._id}`}
                        className="bg-cyan-700 text-white px-3.5 py-1.5 rounded-lg text-xs font-medium hover:bg-cyan-800 shadow-sm"
                      >
                        Open Workspace →
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Recommended Next Tracks */}
      {recommendations.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-[#0e2a33]">Recommended Next Tracks</h2>
            <Link href="/internships" className="text-xs font-semibold text-cyan-700 hover:underline">
              See All →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recommendations.map((rec) => (
              <div key={rec._id} className="bg-white border border-cyan-100 rounded-xl p-4 shadow-xs flex flex-col justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold bg-cyan-50 text-cyan-800 border border-cyan-200 px-2.5 py-0.5 rounded-full">
                    {rec.category}
                  </span>
                  <h3 className="font-bold text-sm text-[#0e2a33] mt-2">{rec.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {rec.level} • {rec.duration}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await apiFetch('/student/enroll', {
                        method: 'POST',
                        body: JSON.stringify({ internshipId: rec._id }),
                      });
                      showToast('Enrolled successfully!');
                      router.push(`/dashboard/enrollments/${res.enrollment._id}`);
                    } catch (e) {
                      showToast(e.message || 'Could not enroll.');
                    }
                  }}
                  className="w-full bg-cyan-600 text-white py-1.5 rounded-lg text-xs font-semibold hover:bg-cyan-700 cursor-pointer"
                >
                  Enroll Now →
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Saved Internships / Wishlist */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#0e2a33]">Saved Internships (Wishlist)</h2>
          <Link href="/internships" className="text-xs font-semibold bg-cyan-50 border border-cyan-200 text-cyan-800 px-3 py-1 rounded-lg hover:bg-cyan-100">
            Browse More →
          </Link>
        </div>
        {bookmarks.length === 0 ? (
          <p className="bg-white border border-cyan-100 rounded-xl p-5 text-sm text-slate-600 shadow-xs">
            No saved internships yet. Click <strong>☆ Save</strong> on any internship card to bookmark it here.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {bookmarks.map((bm) => (
              <div key={bm._id} className="bg-white border border-cyan-100 rounded-xl p-4 shadow-xs flex flex-col justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold bg-cyan-50 text-cyan-800 border border-cyan-200 px-2.5 py-0.5 rounded-full">
                    {bm.category}
                  </span>
                  <h3 className="font-bold text-sm text-[#0e2a33] mt-2">{bm.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {bm.level} • {bm.duration}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const res = await apiFetch('/student/enroll', {
                          method: 'POST',
                          body: JSON.stringify({ internshipId: bm._id }),
                        });
                        showToast('Enrolled successfully!');
                        router.push(`/dashboard/enrollments/${res.enrollment._id}`);
                      } catch (e) {
                        showToast(e.message || 'Could not enroll.');
                      }
                    }}
                    className="flex-1 text-center bg-cyan-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-cyan-700 cursor-pointer"
                  >
                    Enroll Now →
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/student/bookmarks/${bm._id}`, { method: 'POST' });
                      showToast('Removed from wishlist.');
                      await loadDashboard();
                    }}
                    className="bg-slate-100 border border-slate-200 text-slate-700 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-slate-200 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recommended Next Tracks */}
      {recommendations.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-[#0e2a33]">Recommended Next Tracks</h2>
            <Link href="/internships" className="text-xs font-semibold text-cyan-700 hover:underline">
              See All →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recommendations.map((rec) => (
              <div key={rec._id} className="bg-white border border-cyan-100 rounded-xl p-4 shadow-xs flex flex-col justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold bg-cyan-50 text-cyan-800 border border-cyan-200 px-2.5 py-0.5 rounded-full">
                    {rec.category}
                  </span>
                  <h3 className="font-bold text-sm text-[#0e2a33] mt-2">{rec.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {rec.level} • {rec.duration}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await apiFetch('/student/enroll', {
                        method: 'POST',
                        body: JSON.stringify({ internshipId: rec._id }),
                      });
                      showToast('Enrolled successfully!');
                      router.push(`/dashboard/enrollments/${res.enrollment._id}`);
                    } catch (e) {
                      showToast(e.message || 'Could not enroll.');
                    }
                  }}
                  className="w-full bg-cyan-600 text-white py-1.5 rounded-lg text-xs font-semibold hover:bg-cyan-700 cursor-pointer"
                >
                  Enroll Now →
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Certificates */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold">My Certificates</h2>
        {certificates.length === 0 ? (
          <p className="bg-white border border-slate-200 rounded p-5 text-sm text-slate-600">
            No certificates issued yet. Complete all 3 phases and verify payment to earn your certificate.
          </p>
        ) : (
          <div className="bg-white border border-slate-200 rounded overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="p-3">Certificate No</th>
                  <th className="p-3">Internship</th>
                  <th className="p-3">Issue Date</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Download</th>
                </tr>
              </thead>
              <tbody>
                {certificates.map((cert) => (
                  <tr key={cert._id} className="border-b border-slate-100">
                    <td className="p-3 font-mono font-medium">{cert.certificateNumber}</td>
                    <td className="p-3">{cert.internshipTitle}</td>
                    <td className="p-3">{new Date(cert.issueDate).toLocaleDateString('en-IN')}</td>
                    <td className="p-3">
                      <span
                        className={`text-xs px-2 py-0.5 rounded font-medium ${
                          cert.status === 'Valid'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {cert.status}
                      </span>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Verified {cert.verificationCount || 0} time{(cert.verificationCount || 0) === 1 ? '' : 's'}
                      </p>
                    </td>
                    <td className="p-3">
                      {cert.status === 'Valid' ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={`${API_BASE}/student/certificates/${cert._id}/download`}
                            className="inline-flex items-center bg-cyan-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-cyan-700"
                          >
                            Download PDF
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              const url = `${window.location.origin}/verify?cert=${encodeURIComponent(cert.certificateNumber)}`;
                              navigator.clipboard?.writeText(url);
                              setCopiedCert(cert.certificateNumber);
                              showToast('Verify link copied to clipboard!');
                              setTimeout(() => setCopiedCert(''), 2500);
                            }}
                            className="inline-flex items-center bg-cyan-50 border border-cyan-200 text-cyan-800 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-cyan-100 cursor-pointer"
                          >
                            {copiedCert === cert.certificateNumber ? 'Copied!' : 'Copy Verify Link'}
                          </button>
                          <a
                            href={`https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${encodeURIComponent(cert.internshipTitle)}&organizationName=${encodeURIComponent('Qorvexa Internships')}&issueYear=${new Date(cert.issueDate).getFullYear()}&issueMonth=${new Date(cert.issueDate).getMonth() + 1}&certId=${encodeURIComponent(cert.certificateNumber)}&certUrl=${encodeURIComponent(`${typeof window !== 'undefined' ? window.location.origin : ''}/verify?cert=${cert.certificateNumber}`)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center bg-[#0a66c2] text-white px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-[#004182]"
                          >
                            Add to LinkedIn ↗
                          </a>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-xs">Revoked</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Recommended Next Tracks */}
      {recommendations.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-[#0e2a33]">Recommended Next Tracks</h2>
            <Link href="/internships" className="text-xs font-semibold text-cyan-700 hover:underline">
              See All →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recommendations.map((rec) => (
              <div key={rec._id} className="bg-white border border-cyan-100 rounded-xl p-4 shadow-xs flex flex-col justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold bg-cyan-50 text-cyan-800 border border-cyan-200 px-2.5 py-0.5 rounded-full">
                    {rec.category}
                  </span>
                  <h3 className="font-bold text-sm text-[#0e2a33] mt-2">{rec.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {rec.level} • {rec.duration}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await apiFetch('/student/enroll', {
                        method: 'POST',
                        body: JSON.stringify({ internshipId: rec._id }),
                      });
                      showToast('Enrolled successfully!');
                      router.push(`/dashboard/enrollments/${res.enrollment._id}`);
                    } catch (e) {
                      showToast(e.message || 'Could not enroll.');
                    }
                  }}
                  className="w-full bg-cyan-600 text-white py-1.5 rounded-lg text-xs font-semibold hover:bg-cyan-700 cursor-pointer"
                >
                  Enroll Now →
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Notifications & Profile */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Notifications ({unreadCount} unread)</h2>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markNotificationsRead}
                className="text-xs bg-cyan-50 text-cyan-800 border border-cyan-200 px-2.5 py-1 rounded-lg hover:bg-cyan-100 cursor-pointer font-medium"
              >
                Mark all read
              </button>
            )}
          </div>
          {notifications.length === 0 ? (
            <p className="text-sm text-slate-500">No notifications yet.</p>
          ) : (
            <ul className="space-y-2 max-h-64 overflow-y-auto">
              {notifications.map((n) => (
                <li
                  key={n._id}
                  className={`p-2.5 rounded-lg border text-xs ${
                    n.isRead ? 'bg-white border-slate-200' : 'bg-cyan-50 border-cyan-200'
                  }`}
                >
                  <p className="font-semibold">{n.title}</p>
                  <p className="text-slate-600">{n.message}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded p-5 space-y-3">
          <h2 className="text-lg font-bold">Edit Profile</h2>
          {profileErr && <p className="text-xs text-red-600">{profileErr}</p>}
          {profileMsg && <p className="text-xs text-green-700">{profileMsg}</p>}
          <form onSubmit={handleProfileSave} className="space-y-3 text-sm">
            <div>
              <label className="block text-xs font-medium mb-1">Full Name</label>
              <input
                type="text"
                required
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="w-full border border-slate-300 rounded px-3 py-1.5"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Phone</label>
              <input
                type="tel"
                required
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className="w-full border border-slate-300 rounded px-3 py-1.5"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">College</label>
              <input
                type="text"
                required
                value={profile.college}
                onChange={(e) => setProfile({ ...profile, college: e.target.value })}
                className="w-full border border-slate-300 rounded px-3 py-1.5"
              />
            </div>
            <button
              type="submit"
              className="bg-slate-900 text-white px-4 py-2 rounded text-xs font-medium hover:bg-slate-800 cursor-pointer"
            >
              Save Profile
            </button>
          </form>

          <hr className="border-slate-200 my-4" />
          <h3 className="text-sm font-bold text-[#0e2a33]">Change Password</h3>
          {pwErr && <p className="text-xs text-red-600">{pwErr}</p>}
          {pwMsg && <p className="text-xs text-green-700">{pwMsg}</p>}
          <form onSubmit={handleChangePassword} className="space-y-2.5 text-sm">
            <div>
              <label className="block text-xs font-medium mb-1">Current Password</label>
              <PasswordInput
                required
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">New Password (min 6 chars)</label>
              <PasswordInput
                required
                minLength={6}
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              />
            </div>
            <button
              type="submit"
              className="bg-cyan-600 text-white px-4 py-2 rounded text-xs font-medium hover:bg-cyan-700 cursor-pointer"
            >
              Update Password
            </button>
          </form>
        </section>
      </div>

      {leaderboard.length > 0 && (
        <section className="bg-white border border-cyan-100 rounded-xl p-5 shadow-xs space-y-3">
          <h2 className="text-base font-bold text-[#0e2a33]">Top Campus Ambassadors</h2>
          <div className="divide-y divide-slate-100 text-xs">
            {leaderboard.map((amb, i) => (
              <div key={amb.referralCode} className="py-2 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-cyan-50 border border-cyan-200 text-cyan-800 font-bold inline-flex items-center justify-center">
                    #{i + 1}
                  </span>
                  <div>
                    <p className="font-semibold text-[#0e2a33]">{amb.name}</p>
                    <p className="text-slate-500">{amb.college}</p>
                  </div>
                </div>
                <span className="font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                  {amb.referralCount} referral{amb.referralCount === 1 ? '' : 's'}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
