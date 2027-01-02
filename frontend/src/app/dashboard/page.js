'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch, API_BASE } from '../../lib/api';
import { showToast } from '../../components/Toast';
import { DashboardSkeleton } from '../../components/Skeleton';
import PasswordInput from '../../components/PasswordInput';
import UniversitySelect from '../../components/UniversitySelect';
import InternshipCardBanner, { getDomainTagClass } from '../../components/InternshipCardBanner';
import { HoldToDeleteButton } from '../../components/MotionPrimitives';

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
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteErr, setDeleteErr] = useState('');
  const [emailOptOut, setEmailOptOut] = useState(false);
  const [savingEmailPref, setSavingEmailPref] = useState(false);

  // Personalized recommendation preferences
  const [editingPrefs, setEditingPrefs] = useState(false);
  const [prefCats, setPrefCats] = useState([]);
  const [prefLevel, setPrefLevel] = useState('Any');
  const [savingPrefs, setSavingPrefs] = useState(false);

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
      setEmailOptOut(Boolean(res.user.emailOptOut));
      setPrefCats(Array.isArray(res.user.preferredCategories) ? res.user.preferredCategories : []);
      setPrefLevel(res.user.preferredLevel || 'Any');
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
      showToast('Profile saved!');
      loadDashboard();
    } catch (err) {
      setProfileErr(err.message);
    }
  }

  async function handleSavePreferences(cats = prefCats, level = prefLevel) {
    setSavingPrefs(true);
    try {
      const res = await apiFetch('/student/preferences', {
        method: 'PUT',
        body: JSON.stringify({ preferredCategories: cats, preferredLevel: level }),
      });
      showToast(res.message || 'Preferences saved!');
      setEditingPrefs(false);
      await loadDashboard();
    } catch (err) {
      showToast(err.message || 'Could not save preferences.', 'error');
    } finally {
      setSavingPrefs(false);
    }
  }

  function togglePrefCategory(cat) {
    setPrefCats((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  }

  async function markNotificationsRead() {
    await apiFetch('/student/notifications/read', { method: 'POST' });
    loadDashboard();
  }

  if (loading) return <DashboardSkeleton />;
  if (!data) return null;

  const {
    user,
    enrollments = [],
    payments = [],
    certificates = [],
    notifications = [],
    bookmarks = [],
    recommendations = [],
    categories = [],
    leaderboard = [],
  } = data;

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const savedPrefCats = Array.isArray(user.preferredCategories) ? user.preferredCategories : [];
  const hasPrefs = savedPrefCats.length > 0;
  const showPrefPicker = !hasPrefs || editingPrefs;

  // Correctly count passed phases from the phases array
  const passedPhasesCount = enrollments.reduce(
    (sum, e) =>
      sum + (Array.isArray(e.phases) ? e.phases.filter((p) => p.status === 'Passed').length : 0),
    0
  );

  const badges = [
    { id: 'first-step', label: 'First Step', desc: 'Enrolled in a track', unlocked: enrollments.length >= 1, icon: '🚀' },
    {
      id: 'phase-1',
      label: 'Phase 1 Finisher',
      desc: 'Passed Phase 1',
      unlocked: enrollments.some((e) => e.phases?.some((p) => p.phaseNumber === 1 && p.status === 'Passed')),
      icon: '⚡',
    },
    {
      id: 'fast-builder',
      label: 'Fast Builder',
      desc: 'All 3 phases passed',
      unlocked: enrollments.some((e) => Boolean(e.allPhasesPassed)),
      icon: '🏆',
    },
    { id: 'graduate', label: 'Verified Graduate', desc: 'Earned a certificate', unlocked: certificates.length >= 1, icon: '🎓' },
    { id: 'ambassador', label: 'Campus Ambassador', desc: 'Referred 1+ student', unlocked: (user.referralCount || 0) >= 1, icon: '🌟' },
  ];

  const streakPct = Math.min(100, Math.round(((user.loginStreak || 0) / 340) * 100));

  function copyReferralLink() {
    if (!user.referralCode) return;
    const url = `${window.location.origin}/register?ref=${encodeURIComponent(user.referralCode)}`;
    navigator.clipboard?.writeText(url);
    showToast('Referral link copied to clipboard!');
  }

  return (
    <div className="space-y-8">
      {/* Midnight Navy + Coral Hero Command Banner */}
      <section className="relative overflow-hidden rounded-3xl p-6 sm:p-8 text-white shadow-2xl border border-white/20 qrx-tidewell-hero">
        <div className="pointer-events-none absolute inset-0 qrx-fluted-glass opacity-75" />
        <div
          className="hidden sm:block pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(240,90,64,0.45) 0%, transparent 70%)' }}
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <div className="shrink-0 w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-[#ff6b4a] via-[#f05a40] to-[#e11d48] text-white font-extrabold text-2xl flex items-center justify-center shadow-xl border-2 border-white/40">
              {(user.name || 'S')[0].toUpperCase()}
            </div>
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-white">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 qrx-dot-blink" />
                Student Dashboard
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Welcome, {user.name}
              </h1>
              <p className="text-xs sm:text-sm text-slate-100">
                {user.email} {user.college ? `• ${user.college}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/internships"
              className="qrx-btn-coral-luxe px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold border border-orange-200 inline-flex items-center gap-1.5"
            >
              + Enroll in Track
            </Link>
            {user.referralCode && (
              <Link
                href={`/portfolio/${encodeURIComponent(user.referralCode)}`}
                className="bg-white text-[#0a1526] border-2 border-slate-200 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold hover:bg-orange-50 hover:border-[#f05a40] hover:text-[#d9482e] transition inline-flex items-center gap-1.5 shadow-md"
              >
                My Portfolio ↗
              </Link>
            )}
            <Link
              href="/vault"
              className="bg-amber-400 text-[#0a1526] border-2 border-amber-200 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold hover:bg-amber-300 transition shadow-md"
            >
              🪙 {user.coins || 0} Coins
            </Link>
            <a
              href="#delete-account"
              className="bg-red-500/20 border border-red-300/60 text-red-100 hover:bg-red-600 hover:text-white px-3.5 py-2.5 rounded-xl text-xs font-bold transition"
            >
              Delete Account ↓
            </a>
          </div>
        </div>
      </section>

      {/* 4-Card KPI Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Enrolled Tracks', value: enrollments.length, accent: 'border-l-cyan-600', color: 'text-[#0a1526]' },
          { label: 'Phases Passed', value: passedPhasesCount, accent: 'border-l-indigo-600', color: 'text-indigo-800' },
          { label: 'Certificates', value: certificates.length, accent: 'border-l-emerald-600', color: 'text-emerald-800' },
          { label: 'Daily Streak', value: `${user.loginStreak || 0}d`, accent: 'border-l-amber-500', color: 'text-amber-700' },
        ].map((kpi, idx) => (
          <div
            key={kpi.label}
            className={`bg-white border-2 border-slate-300 border-l-4 ${kpi.accent} rounded-2xl p-4 sm:p-5 shadow-sm qrx-card-interactive`}
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">{kpi.label}</p>
            <p className={`text-3xl font-extrabold mt-1.5 ${kpi.color}`}>{kpi.value}</p>
          </div>
        ))}
      </section>

      {/* Daily Coins & 340-Day Streak Reward */}
      <section className="bg-gradient-to-r from-amber-50 via-white to-orange-50 border-2 border-amber-400 rounded-2xl p-5 sm:p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider bg-amber-200 text-[#0a1526] border border-amber-500 px-3 py-0.5 rounded-full">
              Coins: {user.coins || 0}
            </span>
            <span className="text-xs font-extrabold uppercase tracking-wider bg-cyan-100 text-[#0a1526] border border-cyan-400 px-3 py-0.5 rounded-full">
              Streak: {user.loginStreak || 0} / 340 Days
            </span>
            {user.freeRewardUnlocked && !user.freeRewardUsed && (
              <Link
                href="/vault"
                className="text-xs font-extrabold bg-emerald-600 text-white px-3 py-0.5 rounded-full hover:bg-emerald-700"
              >
                Free Certificate Unlocked — Claim →
              </Link>
            )}
          </div>
          <p className="text-xs sm:text-sm text-[#0f172a] font-medium">
            Log in once every day to earn 1 coin. Reach <strong>340 continuous days</strong> to unlock a <strong>FREE Internship + Verified Certificate</strong>!
          </p>
        </div>
        <div className="w-full md:w-72 space-y-1.5 shrink-0">
          <div className="flex justify-between text-xs font-bold text-[#0a1526]">
            <span>340-Day Goal</span>
            <span>{streakPct}%</span>
          </div>
          <div className="w-full h-3 bg-amber-100 rounded-full overflow-hidden border border-amber-400">
            <div
              className="h-full bg-gradient-to-r from-amber-500 via-[#f05a40] to-cyan-600 rounded-full qrx-stu-progress-flow-1"
              style={{ width: `${Math.max(user.loginStreak ? 3 : 0, streakPct)}%` }}
            />
          </div>
        </div>
      </section>

      {/* Milestone Badges & Campus Ambassador Referral Strip */}
      <section className="grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white border-2 border-slate-300 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-extrabold text-[#0a1526]">Milestone Badges &amp; Progress</h2>
            <span className="text-xs font-bold text-[#0a1526] bg-cyan-100 border border-cyan-400 px-3 py-1 rounded-full">
              {passedPhasesCount} Phase{passedPhasesCount === 1 ? '' : 's'} Completed
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {badges.map((b, idx) => (
              <div
                key={b.id}
                className={`rounded-xl border-2 p-3 text-center transition ${
                  b.unlocked
                    ? `bg-gradient-to-b from-cyan-50 to-white border-cyan-500 text-[#0a1526] shadow-sm`
                    : 'bg-slate-50 border-slate-300 text-slate-700'
                }`}
              >
                <div className="text-2xl mb-1">{b.icon}</div>
                <p className="text-xs font-extrabold leading-tight text-[#0a1526]">{b.label}</p>
                <p className="text-[11px] mt-0.5 leading-tight text-slate-600">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#0a1526] to-[#132944] text-white border-2 border-slate-700 rounded-2xl p-5 shadow-lg flex flex-col justify-between space-y-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-orange-300">Campus Ambassador</p>
            <h2 className="text-lg font-extrabold text-white mt-0.5">Invite Classmates</h2>
            <p className="text-xs text-slate-200 mt-1">
              Share your referral code and grow your public portfolio rank.
            </p>
          </div>
          <div className="flex items-center justify-between bg-white text-[#0a1526] border-2 border-slate-300 rounded-xl px-3.5 py-2.5">
            <div>
              <p className="text-[10px] uppercase text-slate-600 font-bold">Your Code</p>
              <p className="font-mono text-sm font-extrabold text-[#0a1526]">{user.referralCode || 'PENDING'}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase text-slate-600 font-bold">Referrals</p>
              <p className="text-lg font-extrabold text-emerald-700">{user.referralCount || 0}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={copyReferralLink}
              disabled={!user.referralCode}
              className="flex-1 qrx-btn-coral-luxe py-2.5 rounded-xl text-xs font-bold disabled:opacity-50 cursor-pointer border border-orange-200"
            >
              Copy Referral
            </button>
            {user.referralCode && (
              <Link
                href={`/portfolio/${encodeURIComponent(user.referralCode)}`}
                className="flex-1 text-center bg-white text-[#0a1526] border-2 border-slate-200 py-2.5 rounded-xl text-xs font-bold hover:bg-cyan-50"
              >
                Portfolio ↗
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Personalized Recommendations (Asks what user wants first!) */}
      <section className="qrx-dash-panel">
        <div className="qrx-dash-ribbon-coral" />
        <div className="p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest bg-orange-50 text-[#d9482e] border border-orange-200 px-3 py-1 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-[#f05a40] qrx-dot-blink" />
                {hasPrefs && !editingPrefs ? 'Tailored To Your Goals' : 'Personalized Track Finder'}
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0a1526]">
                {hasPrefs && !editingPrefs ? 'Recommended For You' : 'Set Your Internship Goals'}
              </h2>
            </div>
            {hasPrefs && !editingPrefs && (
              <button
                type="button"
                onClick={() => setEditingPrefs(true)}
                className="bg-white text-[#0a1526] border border-slate-300 px-4 py-2 rounded-xl text-xs font-bold hover:bg-orange-50 hover:text-[#d9482e] hover:border-[#f05a40] cursor-pointer shadow-xs transition"
              >
                ⚙ Change Goals
              </button>
            )}
          </div>

          {showPrefPicker ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs sm:text-sm text-slate-700 font-medium">
                  Select the tech domains and difficulty level you want. We only recommend tracks that match your exact goals.
                </p>
                <span className="text-[11px] font-extrabold bg-[#0a1526] text-white px-3 py-1 rounded-full">
                  {prefCats.length} Selected
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {categories.map((cat, idx) => {
                  const selected = prefCats.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => togglePrefCategory(cat)}
                      className={`qrx-dash-chip px-3.5 py-2.5 rounded-xl text-xs font-bold border-2 cursor-pointer flex items-center justify-between gap-2 ${
                        selected
                          ? 'bg-gradient-to-r from-[#0a1526] to-[#132944] text-white border-[#f05a40] shadow-md'
                          : 'bg-white text-[#0a1526] border-slate-300 hover:bg-orange-50 hover:border-[#f05a40] hover:text-[#d9482e]'
                      }`}
                    >
                      <span className="truncate">{cat}</span>
                      <span className={`shrink-0 w-5 h-5 rounded-full text-[10px] font-extrabold inline-flex items-center justify-center ${selected ? 'bg-[#f05a40] text-white' : 'bg-slate-100 text-slate-700'}`}>
                        {selected ? '✓' : '+'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#0a1526] mr-1">
                  Difficulty Level:
                </span>
                {['Any', 'Beginner', 'Intermediate', 'Advanced'].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setPrefLevel(lvl)}
                    className={`qrx-dash-chip px-4 py-1.5 rounded-full text-xs font-bold border-2 cursor-pointer ${
                      prefLevel === lvl
                        ? 'bg-gradient-to-r from-[#ff6b4a] to-[#e11d48] text-white border-[#d9482e] shadow-sm'
                        : 'bg-white text-[#0a1526] border-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  disabled={savingPrefs || prefCats.length === 0}
                  onClick={() => handleSavePreferences(prefCats, prefLevel)}
                  className="qrx-btn-coral-luxe px-6 py-3 rounded-xl text-xs sm:text-sm font-bold disabled:opacity-50 cursor-pointer"
                >
                  {savingPrefs ? 'Saving Goals...' : 'Show My Recommendations →'}
                </button>
                {editingPrefs && (
                  <button
                    type="button"
                    onClick={() => setEditingPrefs(false)}
                    className="bg-white text-[#0a1526] border-2 border-slate-300 px-5 py-3 rounded-xl text-xs font-bold hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
                {hasPrefs && (
                  <button
                    type="button"
                    onClick={() => handleSavePreferences([], 'Any')}
                    className="bg-white text-red-700 border-2 border-red-300 px-5 py-3 rounded-xl text-xs font-bold hover:bg-red-50 cursor-pointer"
                  >
                    Reset Interests
                  </button>
                )}
              </div>
            </div>
          ) : recommendations.length === 0 ? (
            <div className="qrx-dash-empty p-6 text-center space-y-2">
              <p className="text-sm font-bold text-[#0a1526]">
                No un-enrolled tracks matched {savedPrefCats.join(', ')} ({user.preferredLevel || 'Any'}).
              </p>
              <p className="text-xs text-slate-600">
                Try clicking <strong>Change Goals</strong> or explore the full catalog.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {recommendations.map((rec, idx) => (
                <div key={rec._id} className={`group bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-md flex flex-col justify-between qrx-card-interactive`}>
                  <div>
                    <InternshipCardBanner
                      category={rec.category}
                      title={rec.title}
                      level={rec.level}
                      duration={rec.duration}
                      index={idx}
                    />
                    <div className="p-4 pb-2 space-y-1.5">
                      <span className={`inline-block text-[11px] font-bold border px-2.5 py-0.5 rounded-full ${getDomainTagClass(rec.category)}`}>
                        {rec.category}
                      </span>
                      <h3 className="font-extrabold text-sm text-[#0a1526]">{rec.title}</h3>
                    </div>
                  </div>
                  <div className="p-4 pt-2">
                    <Link
                      href={`/internships/${rec.slug}`}
                      className="block text-center w-full qrx-btn-navy-luxe py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      Review &amp; Enroll →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Enrolled Internships */}
      <section className="qrx-dash-panel">
        <div className="qrx-dash-ribbon-cyan" />
        <div className="p-5 sm:p-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-widest text-cyan-700">Active Learning</p>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0a1526]">My Enrolled Internships</h2>
            </div>
            <Link href="/internships" className="qrx-btn-navy-luxe px-4 py-2 rounded-xl text-xs font-bold">
              Explore All →
            </Link>
          </div>
          {enrollments.length === 0 ? (
            <div className="qrx-dash-empty p-8 text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-cyan-500 to-teal-600 text-white text-2xl flex items-center justify-center shadow-lg">
                🚀
              </div>
              <p className="text-base font-extrabold text-[#0a1526]">You have not enrolled in any internships yet.</p>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                Pick your goal above or browse all live tracks to download your first Offer Letter PDF instantly.
              </p>
              <Link href="/internships" className="inline-flex items-center qrx-btn-coral-luxe px-6 py-2.5 rounded-xl text-sm font-bold">
                Browse Internships →
              </Link>
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {enrollments.map((enr, idx) => {
              const payment = payments.find((p) => String(p.enrollmentId) === String(enr._id));
              const passedCount = (enr.phases || []).filter((p) => p.status === 'Passed').length;
              const pct = Math.round((passedCount / 3) * 100);
              return (
                <div key={enr._id} className={`bg-white border-2 border-slate-300 rounded-2xl overflow-hidden shadow-md flex flex-col justify-between qrx-card-interactive`}>
                  <InternshipCardBanner
                    category={enr.internshipId?.category}
                    title={enr.internshipId?.title}
                    level={enr.internshipId?.level}
                    duration={enr.internshipId?.duration}
                    index={idx}
                  />
                  <div className="p-5 space-y-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-extrabold text-base text-[#0a1526]">{enr.internshipId?.title}</h3>
                      <span className="shrink-0 text-[11px] px-2.5 py-0.5 rounded-full bg-cyan-100 border border-cyan-400 text-[#0a1526] font-bold">
                        {enr.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-xs">
                      {(enr.phases || []).map((p) => (
                        <div
                          key={p.phaseNumber}
                          className={`border-2 rounded-xl p-2 text-center ${
                            p.status === 'Passed'
                              ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                              : p.status === 'Rejected'
                              ? 'bg-red-50 border-red-400 text-red-900'
                              : p.status === 'Locked'
                              ? 'bg-slate-50 border-slate-300 text-slate-600'
                              : 'bg-cyan-50 border-cyan-400 text-[#0a1526]'
                          }`}
                        >
                          <p className="font-extrabold">Phase {p.phaseNumber}</p>
                          <p className="font-semibold text-[11px]">{p.status}</p>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-bold text-[#0a1526]">
                        <span>Progress ({passedCount}/3 phases)</span>
                        <span className="text-cyan-800">{pct}%</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-300">
                        <div
                          className="h-full bg-gradient-to-r from-cyan-500 to-emerald-500 rounded-full qrx-stu-progress-flow-2"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200 text-xs">
                      <span className="font-semibold text-slate-700">
                        Payment: {payment ? payment.status : enr.allPhasesPassed ? 'Unlocked' : 'Locked'}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {enr.offerLetterDownloadedAt ? (
                          <span className="bg-slate-100 border border-slate-300 text-slate-600 px-3 py-1.5 rounded-lg font-bold cursor-not-allowed">
                            ✓ Offer Letter Used
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const blob = await apiFetch(`/student/enrollments/${enr._id}/offer-letter`);
                                const url = window.URL.createObjectURL(blob);
                                const a = document.createElement('a');
                                a.href = url;
                                a.download = `Qorvexa-Offer-Letter-${String(enr._id).slice(-8).toUpperCase()}.pdf`;
                                a.click();
                                window.URL.revokeObjectURL(url);
                                showToast('Offer letter downloaded (one-time download used).');
                                await loadDashboard();
                              } catch (e) {
                                showToast(e.message || 'Offer letter already downloaded.', 'error');
                                await loadDashboard();
                              }
                            }}
                            className="bg-white border-2 border-slate-300 text-[#0a1526] px-3 py-1.5 rounded-lg font-bold hover:border-cyan-600 cursor-pointer"
                          >
                            Offer Letter (1×)
                          </button>
                        )}
                        {payment && ['Verified', 'Certificate Issued'].includes(payment.status) && (
                          <a
                            href={`${API_BASE}/student/payments/${payment._id}/receipt`}
                            className="bg-emerald-50 border-2 border-emerald-400 text-emerald-900 px-3 py-1.5 rounded-lg font-bold hover:bg-emerald-100"
                          >
                            Receipt
                          </a>
                        )}
                        <Link
                          href={`/dashboard/enrollments/${enr._id}`}
                          className="qrx-btn-navy-luxe px-3.5 py-1.5 rounded-lg font-bold border border-slate-700"
                        >
                          Workspace →
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </div>
      </section>

      {/* Saved Internships / Wishlist */}
      <section className="qrx-dash-panel">
        <div className="qrx-dash-ribbon-emerald" />
        <div className="p-5 sm:p-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-700">Bookmarked Tracks</p>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0a1526]">Saved Internships (Wishlist)</h2>
            </div>
            <Link href="/internships" className="bg-white border border-slate-300 text-[#0a1526] px-4 py-2 rounded-xl text-xs font-bold hover:bg-emerald-50 hover:border-emerald-500 transition">
              Browse More →
            </Link>
          </div>
          {bookmarks.length === 0 ? (
            <div className="qrx-dash-empty p-6 text-center space-y-1.5">
              <p className="text-sm font-bold text-[#0a1526]">No saved internships yet.</p>
              <p className="text-xs text-slate-600">Click <strong>☆ Save</strong> on any internship card to keep it here for later.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {bookmarks.map((bm, idx) => (
                <div key={bm._id} className={`bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col justify-between gap-3 qrx-card-interactive`}>
                  <div>
                    <span className={`inline-block text-[11px] font-bold border px-2.5 py-0.5 rounded-full ${getDomainTagClass(bm.category)}`}>
                      {bm.category}
                    </span>
                    <h3 className="font-extrabold text-sm text-[#0a1526] mt-2">{bm.title}</h3>
                    <p className="text-xs font-medium text-slate-600 mt-0.5">
                      {bm.level} • {bm.duration}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Link
                      href={`/internships/${bm.slug}`}
                      className="flex-1 text-center qrx-btn-navy-luxe px-3 py-2 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      Review &amp; Enroll →
                    </Link>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/student/bookmarks/${bm._id}`, { method: 'POST' });
                        showToast('Removed from wishlist.');
                        await loadDashboard();
                      }}
                      className="bg-slate-100 text-[#0a1526] px-3 py-2 rounded-xl text-xs font-bold hover:bg-red-50 hover:text-red-700 cursor-pointer transition"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Certificates */}
      <section className="qrx-dash-panel">
        <div className="qrx-dash-ribbon-coral" />
        <div className="p-5 sm:p-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#d9482e]">Verified Credentials</p>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0a1526]">My Certificates</h2>
            </div>
            <Link href="/verify" className="bg-white border border-slate-300 text-[#0a1526] px-4 py-2 rounded-xl text-xs font-bold hover:bg-orange-50 hover:border-[#f05a40] transition">
              Public Verify ↗
            </Link>
          </div>
          {certificates.length === 0 ? (
            <div className="qrx-dash-empty p-6 text-center space-y-1.5">
              <div className="text-3xl">🎓</div>
              <p className="text-sm font-bold text-[#0a1526]">No certificates issued yet.</p>
              <p className="text-xs text-slate-600">Complete all 3 phases and verify payment to earn your QR &amp; barcode-verified certificate.</p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto shadow-sm">
              <table className="w-full text-sm text-left text-[#0a1526]">
                <thead className="bg-[#0a1526] text-white text-xs uppercase font-bold">
                  <tr>
                    <th className="p-3.5">Certificate No</th>
                    <th className="p-3.5">Internship</th>
                    <th className="p-3.5">Issue Date</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {certificates.map((cert) => (
                    <tr key={cert._id} className="border-b border-slate-200 hover:bg-slate-50 transition">
                      <td className="p-3.5 font-mono font-bold">{cert.certificateNumber}</td>
                      <td className="p-3.5 font-semibold">{cert.internshipTitle}</td>
                      <td className="p-3.5">{new Date(cert.issueDate).toLocaleDateString('en-IN')}</td>
                      <td className="p-3.5">
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full font-bold border ${
                            cert.status === 'Valid'
                              ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                              : 'bg-red-50 border-red-400 text-red-900'
                          }`}
                        >
                          {cert.status}
                        </span>
                        <p className="text-[11px] text-slate-600 mt-1">
                          Verified {cert.verificationCount || 0} time{(cert.verificationCount || 0) === 1 ? '' : 's'}
                        </p>
                      </td>
                      <td className="p-3.5">
                        {cert.status === 'Valid' ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <a
                              href={`${API_BASE}/student/certificates/${cert._id}/download`}
                              className="qrx-btn-coral-luxe px-3 py-1.5 rounded-lg text-xs font-bold"
                            >
                              Download PDF
                            </a>
                            <button
                              type="button"
                              onClick={() => {
                                const url = `${window.location.origin}/verify?cert=${encodeURIComponent(cert.certificateNumber)}`;
                                navigator.clipboard?.writeText(url);
                                setCopiedCert(cert.certificateNumber);
                                showToast('Verify link copied!');
                                setTimeout(() => setCopiedCert(''), 2500);
                              }}
                              className="bg-white border border-slate-300 text-[#0a1526] px-3 py-1.5 rounded-lg text-xs font-bold hover:border-cyan-600 cursor-pointer"
                            >
                              {copiedCert === cert.certificateNumber ? 'Copied!' : 'Copy Link'}
                            </button>
                            <a
                              href={`https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${encodeURIComponent(cert.internshipTitle)}&organizationName=${encodeURIComponent('Qorvexa Internships')}&issueYear=${new Date(cert.issueDate).getFullYear()}&issueMonth=${new Date(cert.issueDate).getMonth() + 1}&certId=${encodeURIComponent(cert.certificateNumber)}&certUrl=${encodeURIComponent(`${typeof window !== 'undefined' ? window.location.origin : ''}/verify?cert=${cert.certificateNumber}`)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="bg-[#0a66c2] text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-[#004182]"
                            >
                              LinkedIn ↗
                            </a>
                          </div>
                        ) : (
                          <span className="text-red-700 font-bold text-xs">Revoked</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Notifications & Profile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 qrx-dash-panel">
          <div className="qrx-dash-ribbon-cyan" />
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-widest text-cyan-700">Activity Feed</p>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#0a1526]">
                  Notifications <span className="text-xs font-bold bg-cyan-100 text-[#0a1526] px-2.5 py-0.5 rounded-full ml-1">{unreadCount} unread</span>
                </h2>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markNotificationsRead}
                  className="text-xs bg-white text-[#0a1526] border border-slate-300 px-3 py-1.5 rounded-lg hover:bg-cyan-50 hover:border-cyan-500 cursor-pointer font-bold"
                >
                  Mark all read
                </button>
              )}
            </div>
            {notifications.length === 0 ? (
              <div className="qrx-dash-empty p-6 text-center space-y-1">
                <p className="text-sm font-bold text-[#0a1526]">All caught up!</p>
                <p className="text-xs text-slate-600">No notifications yet.</p>
              </div>
            ) : (
              <ul className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                {notifications.map((n, idx) => (
                  <li
                    key={n._id}
                    className={`p-3.5 rounded-xl border text-xs transition ${
                      n.isRead ? 'bg-white border-slate-200 text-[#0f172a]' : 'bg-gradient-to-r from-cyan-50 to-white border-cyan-400 text-[#0a1526] shadow-xs'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#f05a40] shrink-0" />}
                      <p className="font-extrabold">{n.title}</p>
                    </div>
                    <p className="text-slate-700 mt-1 leading-relaxed">{n.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="lg:col-span-7 qrx-dash-panel">
          <div className="qrx-dash-ribbon-coral" />
          <div className="p-5 sm:p-6 space-y-5">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#d9482e]">Account Settings</p>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#0a1526]">Edit Profile &amp; Security</h2>
            </div>

            <div className="qrx-dash-form-box p-4 sm:p-5 space-y-3.5">
              <h3 className="text-sm font-extrabold text-[#0a1526]">Personal Details</h3>
              {profileErr && <p className="text-xs font-bold text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">{profileErr}</p>}
              {profileMsg && <p className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-lg">{profileMsg}</p>}
              <form onSubmit={handleProfileSave} className="space-y-3 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#0a1526] mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={profile.name}
                      onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                      className="w-full qrx-input-luxe rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#0a1526] mb-1">Phone (Optional)</label>
                    <input
                      type="tel"
                      inputMode="tel"
                      placeholder="10-digit Indian mobile"
                      value={profile.phone}
                      onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                      className="w-full qrx-input-luxe rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#0a1526] mb-1">University / College (Search All India)</label>
                  <UniversitySelect
                    required
                    value={profile.college}
                    onChange={(college) => setProfile({ ...profile, college })}
                  />
                </div>
                <button
                  type="submit"
                  className="qrx-btn-navy-luxe px-6 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Save Profile Changes
                </button>
              </form>
            </div>

            <div className="qrx-dash-form-box p-4 sm:p-5 space-y-3.5">
              <h3 className="text-sm font-extrabold text-[#0a1526]">Change Password</h3>
              {pwErr && <p className="text-xs font-bold text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">{pwErr}</p>}
              {pwMsg && <p className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-lg">{pwMsg}</p>}
              <form onSubmit={handleChangePassword} className="space-y-3 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#0a1526] mb-1">Current Password</label>
                    <PasswordInput
                      required
                      value={pwForm.currentPassword}
                      onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#0a1526] mb-1">New Password (min 6)</label>
                    <PasswordInput
                      required
                      minLength={6}
                      value={pwForm.newPassword}
                      onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="qrx-btn-coral-luxe px-6 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Update Password
                </button>
              </form>
            </div>
          </div>
        </section>
      </div>

      {leaderboard.length > 0 && (
        <section className="qrx-dash-panel">
          <div className="qrx-dash-ribbon-emerald" />
          <div className="p-5 sm:p-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-700">Community Leaderboard</p>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#0a1526]">Top Campus Ambassadors</h2>
              </div>
              <span className="text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300 px-3 py-1 rounded-full">
                🏆 Live Rankings
              </span>
            </div>
            <div className="space-y-2.5 text-xs">
              {leaderboard.map((amb, i) => {
                const rankStyle =
                  i === 0
                    ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-white'
                    : i === 1
                    ? 'bg-slate-300 text-[#0a1526]'
                    : i === 2
                    ? 'bg-amber-700 text-white'
                    : 'bg-[#0a1526] text-white';
                return (
                  <div
                    key={amb.referralCode}
                    className={`p-3.5 rounded-xl bg-white border border-slate-200 hover:border-[#f05a40] hover:shadow-md transition flex items-center justify-between`}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`w-8 h-8 rounded-xl font-extrabold text-sm inline-flex items-center justify-center shadow-sm ${rankStyle}`}>
                        #{i + 1}
                      </span>
                      <div>
                        <p className="font-extrabold text-sm text-[#0a1526]">{amb.name}</p>
                        <p className="text-slate-600 font-medium">{amb.college}</p>
                      </div>
                    </div>
                    <span className="font-extrabold text-emerald-900 bg-emerald-50 border border-emerald-400 px-3.5 py-1 rounded-full">
                      {amb.referralCount} referral{amb.referralCount === 1 ? '' : 's'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Privacy & Account Deletion (Right to Erasure) */}
      <section id="delete-account" className="scroll-mt-24 qrx-dash-panel border border-red-200/80">
        <div className="h-1.5 bg-gradient-to-r from-[#ff2a2a] via-[#ff003c] to-[#e11d48]" />
        <div className="p-5 sm:p-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-[#0a1526]">Privacy, Unsubscribe &amp; Delete Account</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Your phone number is encrypted at rest using <strong>AES-256-GCM</strong>. Read our{' '}
                <Link href="/privacy" className="font-bold text-cyan-800 underline">
                  Privacy Policy
                </Link>
                ,{' '}
                <Link href="/cookies" className="font-bold text-cyan-800 underline">
                  Cookies
                </Link>
                , or{' '}
                <Link href="/data-deletion" className="font-bold text-cyan-800 underline">
                  Data Deletion Guide
                </Link>
                .
              </p>
            </div>
          </div>

          <label className="flex items-start gap-2.5 cursor-pointer rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700 max-w-xl">
            <input
              type="checkbox"
              checked={emailOptOut}
              disabled={savingEmailPref}
              onChange={async (e) => {
                const nextVal = e.target.checked;
                setSavingEmailPref(true);
                setEmailOptOut(nextVal);
                try {
                  const res = await apiFetch('/student/email-preferences', {
                    method: 'POST',
                    body: JSON.stringify({ emailOptOut: nextVal }),
                  });
                  showToast(res.message);
                } catch (err) {
                  setEmailOptOut(!nextVal);
                  setDeleteErr(err.message);
                } finally {
                  setSavingEmailPref(false);
                }
              }}
              className="mt-0.5 w-4 h-4 accent-[#0a1526] shrink-0 cursor-pointer"
            />
            <span>
              <strong>Unsubscribe from optional announcement emails.</strong> Essential security emails
              (OTPs, password resets, account deletion confirmations) are still sent when triggered.
            </span>
          </label>

          {deleteErr && (
            <p className="text-xs font-semibold text-red-800 bg-red-50 border border-red-200 px-3.5 py-2.5 rounded-xl">
              {deleteErr}
            </p>
          )}

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!deleteConfirm || !deletePassword) {
                setDeleteErr('Enter your current password and check the confirmation box.');
                return;
              }
              if (!window.confirm('Permanently delete your Qorvexa account and personal data? This cannot be undone.')) {
                return;
              }
              setDeletingAccount(true);
              setDeleteErr('');
              try {
                await apiFetch('/student/account', {
                  method: 'DELETE',
                  body: JSON.stringify({ password: deletePassword, confirmDelete: true }),
                });
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(new Event('qorvexa-auth-changed'));
                }
                showToast('Your account has been permanently deleted.');
                router.push('/');
              } catch (err) {
                setDeleteErr(err.message);
              } finally {
                setDeletingAccount(false);
              }
            }}
            className="space-y-3 text-xs sm:text-sm max-w-xl"
          >
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                Confirm Current Password
              </label>
              <PasswordInput
                required
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
              />
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-700">
              <input
                type="checkbox"
                checked={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-red-600 shrink-0 cursor-pointer"
              />
              <span>
                I understand that deleting my account permanently removes my profile, notifications,
                and incomplete enrollments. This action cannot be undone.
              </span>
            </label>

            <HoldToDeleteButton
              label={deletingAccount ? 'DELETING...' : 'DELETE'}
              hint="Hold for 1.2s to permanently delete your account"
              disabled={deletingAccount || !deleteConfirm || !deletePassword}
              onConfirm={async () => {
                if (!deleteConfirm || !deletePassword) {
                  setDeleteErr('Enter your current password and check the confirmation box.');
                  return;
                }
                setDeletingAccount(true);
                setDeleteErr('');
                try {
                  await apiFetch('/student/account', {
                    method: 'DELETE',
                    body: JSON.stringify({ password: deletePassword, confirmDelete: true }),
                  });
                  if (typeof window !== 'undefined') {
                    window.dispatchEvent(new Event('qorvexa-auth-changed'));
                  }
                  showToast('Your account has been permanently deleted.');
                  router.push('/');
                } catch (err) {
                  setDeleteErr(err.message);
                } finally {
                  setDeletingAccount(false);
                }
              }}
            />
          </form>
        </div>
      </section>
    </div>
  );
}
