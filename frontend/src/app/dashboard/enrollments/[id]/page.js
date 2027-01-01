'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiFetch, API_BASE } from '../../../../lib/api';
import { showToast } from '../../../../components/Toast';
import { getDomainTagClass } from '../../../../components/InternshipCardBanner';
import { ThankYouPopup, UploadIndicator, BounceLoader } from '../../../../components/MotionPrimitives';

function parseYouTubeId(url) {
  try {
    const u = new URL(String(url || '').trim());
    if (u.hostname === 'youtu.be') return u.pathname.split('/').filter(Boolean)[0] || '';
    if (u.hostname.includes('youtube.com')) {
      if (u.pathname === '/watch') return u.searchParams.get('v') || '';
      if (u.pathname.startsWith('/embed/') || u.pathname.startsWith('/shorts/')) {
        return u.pathname.split('/')[2] || '';
      }
    }
    return '';
  } catch {
    return '';
  }
}

const PHASE_ACCENT = [
  'from-[#ff6b4a] via-[#f05a40] to-amber-500',
  'from-cyan-500 via-sky-500 to-blue-600',
  'from-emerald-500 via-teal-500 to-cyan-600',
];

export default function EnrollmentWorkspacePage() {
  const { id } = useParams();
  const router = useRouter();
  const [data, setData] = useState(null);
  const [activePhase, setActivePhase] = useState(1);
  const [videoLang, setVideoLang] = useState('hindi');
  const [watchedMap, setWatchedMap] = useState({});
  const [githubUrl, setGithubUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [showThankYou, setShowThankYou] = useState(false);

  async function loadEnrollment() {
    try {
      const res = await apiFetch(`/student/enrollments/${id}`);
      setData(res);
      const phases = res.enrollment.phases || [];
      const firstOpen =
        phases.find((p) => ['Unlocked', 'Rejected', 'Pending Review'].includes(p.status)) ||
        phases[0];
      if (firstOpen) {
        setActivePhase(firstOpen.phaseNumber);
        setGithubUrl(firstOpen.githubUrl || '');
      }
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        router.replace('/login');
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem('qorvexa_video_lang');
      if (savedLang === 'hindi' || savedLang === 'english') {
        setVideoLang(savedLang);
      }
      const nextWatched = {};
      [1, 2, 3].forEach((n) => {
        nextWatched[n] = localStorage.getItem(`qrx_watched_${id}_p${n}`) === '1';
      });
      setWatchedMap(nextWatched);
    } catch {
      // ignore storage errors
    }
    if (id) loadEnrollment();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function changeVideoLang(lang) {
    setVideoLang(lang);
    try {
      localStorage.setItem('qorvexa_video_lang', lang);
    } catch {
      // ignore
    }
  }

  function toggleWatched(phaseNum) {
    const key = `qrx_watched_${id}_p${phaseNum}`;
    const next = !watchedMap[phaseNum];
    try {
      localStorage.setItem(key, next ? '1' : '0');
    } catch {
      // ignore
    }
    setWatchedMap((prev) => ({ ...prev, [phaseNum]: next }));
    showToast(next ? `Phase ${phaseNum} marked as watched.` : `Phase ${phaseNum} unmarked.`);
  }

  function selectPhase(num) {
    setActivePhase(num);
    setError('');
    setMessage('');
    const p = data?.enrollment?.phases?.find((x) => x.phaseNumber === num);
    setGithubUrl(p?.githubUrl || '');
  }

  async function handleSubmitPhase(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setMessage('');
    try {
      const res = await apiFetch(`/student/enrollments/${id}/phases/${activePhase}/submit`, {
        method: 'POST',
        body: JSON.stringify({ githubUrl }),
      });
      setMessage(res.message);
      setShowThankYou(true);
      showToast(res.message, 'success');
      await loadEnrollment();
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto bg-white border border-slate-200 rounded-2xl p-10 text-center shadow-sm">
        <BounceLoader label="Loading your internship workspace..." />
      </div>
    );
  }
  if (!data) {
    return (
      <div className="max-w-2xl mx-auto bg-red-50 border border-red-200 text-red-800 rounded-2xl p-6 text-sm font-semibold">
        {error || 'Enrollment not found.'}
      </div>
    );
  }

  const { enrollment, payment, certificate, feeInr } = data;
  const internship = enrollment.internshipId;
  const currentProgress = (enrollment.phases || []).find((p) => p.phaseNumber === activePhase);
  const currentDef = (internship.phases || []).find((p) => p.phaseNumber === activePhase);
  const passedCount = (enrollment.phases || []).filter((p) => p.status === 'Passed').length;
  const progressPct = Math.round((passedCount / 3) * 100);

  const hindiId = parseYouTubeId(currentDef?.youtubeUrlHindi);
  const englishId = parseYouTubeId(currentDef?.youtubeUrlEnglish);
  const activeVideoId =
    videoLang === 'hindi' ? hindiId || englishId : englishId || hindiId;
  const isWatched = Boolean(watchedMap[activePhase]);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Workspace Hero Header */}
      <section className="relative overflow-hidden rounded-3xl text-white shadow-xl qrx-tidewell-hero qrx-fade-up">
        <div className="pointer-events-none absolute inset-0 qrx-fluted-glass opacity-55" />
        <div className="relative p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-bold bg-white text-[#0a1526] px-3.5 py-1.5 rounded-full hover:bg-orange-50 hover:text-[#d9482e] transition"
            >
              ← Back to Dashboard
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              {enrollment.offerLetterDownloadedAt ? (
                <span className="text-xs font-bold bg-white/10 text-slate-200 px-3.5 py-1.5 rounded-full cursor-not-allowed">
                  ✓ Offer Letter Downloaded
                </span>
              ) : (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const blob = await apiFetch(`/student/enrollments/${enrollment._id}/offer-letter`);
                      const url = window.URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `Qorvexa-Offer-Letter-${String(enrollment._id).slice(-8).toUpperCase()}.pdf`;
                      a.click();
                      window.URL.revokeObjectURL(url);
                      showToast('Offer letter downloaded (one-time download used).');
                      await loadEnrollment();
                    } catch (err) {
                      showToast(err.message || 'Offer letter already downloaded.', 'error');
                      await loadEnrollment();
                    }
                  }}
                  className="text-xs font-bold bg-white/15 hover:bg-white/25 text-white px-3.5 py-1.5 rounded-full transition cursor-pointer"
                >
                  📄 Download Offer Letter (1×)
                </button>
              )}
              {enrollment.allPhasesPassed ? (
                certificate ? (
                  <a
                    href={`${API_BASE}/student/certificates/${certificate._id}/download`}
                    className="text-xs font-bold bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-1.5 rounded-full shadow-md transition"
                  >
                    Download Certificate PDF
                  </a>
                ) : (
                  <Link
                    href={`/dashboard/enrollments/${id}/payment`}
                    className="qrx-btn-coral-luxe text-xs font-bold px-4 py-1.5 rounded-full"
                  >
                    {payment ? `Payment (${payment.status})` : `Unlock Certificate (Rs ${feeInr})`}
                  </Link>
                )
              ) : (
                <span className="text-xs font-bold bg-white/15 text-slate-100 px-3.5 py-1.5 rounded-full">
                  Complete 3 phases to unlock Certificate
                </span>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-[11px] font-bold border px-2.5 py-0.5 rounded-full ${getDomainTagClass(internship.category)}`}>
                {internship.category}
              </span>
              <span className="text-[11px] font-bold bg-white/15 text-white px-2.5 py-0.5 rounded-full">
                {internship.level} • {internship.duration}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              {internship.title}
            </h1>
          </div>

          <div className="space-y-1.5 max-w-md">
            <div className="flex justify-between text-xs font-bold text-slate-100">
              <span>Overall Progress ({passedCount}/3 Phases)</span>
              <span>{progressPct}%</span>
            </div>
            <div className="w-full h-2.5 bg-white/20 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#ff6b4a] via-amber-400 to-emerald-400 rounded-full transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Clean Phase Tabs (no distracting animations) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {(enrollment.phases || []).map((p) => {
          const isLocked = p.status === 'Locked';
          const isActive = activePhase === p.phaseNumber;
          const statusStyle =
            p.status === 'Passed'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
              : p.status === 'Rejected'
              ? 'bg-red-50 text-red-800 border-red-300'
              : p.status === 'Pending Review'
              ? 'bg-amber-50 text-amber-800 border-amber-300'
              : p.status === 'Locked'
              ? 'bg-slate-100 text-slate-500 border-slate-200'
              : 'bg-cyan-50 text-cyan-800 border-cyan-300';

          return (
            <button
              key={p.phaseNumber}
              type="button"
              disabled={isLocked}
              onClick={() => selectPhase(p.phaseNumber)}
              className={`p-4 rounded-2xl border-2 text-left transition ${
                isActive
                  ? 'border-[#f05a40] bg-white shadow-md'
                  : 'border-slate-200 bg-white hover:border-slate-400'
              } ${isLocked ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-extrabold text-[#0a1526]">Phase 0{p.phaseNumber}</p>
                <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${statusStyle}`}>
                  {p.status}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1 truncate">
                {(internship.phases || []).find((d) => d.phaseNumber === p.phaseNumber)?.title}
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Phase Workspace */}
      {currentProgress?.status === 'Locked' ? (
        <div className="qrx-dash-panel p-8 text-center space-y-2">
          <div className="text-3xl">🔒</div>
          <p className="text-base font-extrabold text-[#0a1526]">Phase 0{activePhase} is Locked</p>
          <p className="text-sm text-slate-600">
            {activePhase === 1
              ? 'Please wait for the administrator to unlock Phase 1 for your enrollment.'
              : `Complete and pass Phase ${activePhase - 1} to unlock this phase.`}
          </p>
        </div>
      ) : (
        <section className="qrx-dash-panel">
          <div className={`h-1.5 w-full bg-gradient-to-r ${PHASE_ACCENT[(activePhase - 1) % 3]}`} />
          <div className="p-5 sm:p-7 space-y-6">
            {/* Phase Title Row */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-extrabold text-[#d9482e] uppercase tracking-wider">
                  Phase 0{activePhase}
                </p>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#0a1526] mt-0.5">
                  {currentDef?.title}
                </h2>
              </div>
              <span className="text-xs px-3 py-1 rounded-full font-bold bg-cyan-50 border border-cyan-300 text-[#0a1526]">
                {currentProgress?.status}
              </span>
            </div>

            {/* Tutorial Video Theater */}
            <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-extrabold text-[#0a1526]">Tutorial Video</p>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => toggleWatched(activePhase)}
                    className={`px-3 py-1.5 rounded-lg font-bold border cursor-pointer transition ${
                      isWatched
                        ? 'bg-emerald-600 text-white border-emerald-700'
                        : 'bg-white text-[#0a1526] border-slate-300 hover:bg-emerald-50 hover:border-emerald-400'
                    }`}
                  >
                    {isWatched ? '✓ Watched' : 'Mark Video Watched'}
                  </button>
                  {hindiId && (
                    <button
                      type="button"
                      onClick={() => changeVideoLang('hindi')}
                      className={`px-3.5 py-1.5 rounded-lg font-bold cursor-pointer transition ${
                        videoLang === 'hindi' || !englishId
                          ? 'bg-[#0a1526] text-white'
                          : 'bg-white border border-slate-300 text-[#0a1526] hover:bg-slate-100'
                      }`}
                    >
                      Hindi
                    </button>
                  )}
                  {englishId && (
                    <button
                      type="button"
                      onClick={() => changeVideoLang('english')}
                      className={`px-3.5 py-1.5 rounded-lg font-bold cursor-pointer transition ${
                        videoLang === 'english' || !hindiId
                          ? 'bg-[#0a1526] text-white'
                          : 'bg-white border border-slate-300 text-[#0a1526] hover:bg-slate-100'
                      }`}
                    >
                      English
                    </button>
                  )}
                </div>
              </div>

              {activeVideoId ? (
                <div className="aspect-video w-full bg-black rounded-xl overflow-hidden shadow-lg border border-slate-300">
                  <iframe
                    src={`https://www.youtube.com/embed/${activeVideoId}`}
                    title={`Phase ${activePhase} Tutorial Video`}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <p className="text-xs text-slate-600 bg-white border border-slate-200 rounded-xl p-4">
                  No Hindi or English YouTube tutorial has been added for this phase yet.
                </p>
              )}
            </div>

            {/* Project Question */}
            {currentDef?.question && (
              <div className="bg-orange-50/70 border border-orange-200 border-l-4 border-l-[#f05a40] rounded-xl p-4 space-y-1">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#d9482e]">
                  Phase {activePhase} Project Question
                </p>
                <p className="text-sm font-semibold text-[#0a1526] leading-relaxed">
                  {currentDef.question}
                </p>
              </div>
            )}

            {/* Task & Deliverables */}
            <div className="space-y-3 text-sm text-slate-700">
              <p className="leading-relaxed">{currentDef?.taskDescription}</p>
              {currentDef?.deliverables && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-extrabold uppercase tracking-wider text-[#0a1526]">
                    Deliverables:
                  </span>
                  <span className="bg-emerald-50 text-emerald-900 border border-emerald-300 px-3 py-1 rounded-full font-semibold">
                    ✓ {currentDef.deliverables}
                  </span>
                </div>
              )}
            </div>

            {currentProgress?.status === 'Rejected' && currentProgress.adminComment && (
              <div className="bg-red-50 border border-red-300 text-red-800 p-4 rounded-xl text-sm font-medium">
                <strong>Admin Feedback:</strong> {currentProgress.adminComment}
              </div>
            )}

            {error && (
              <p className="text-sm font-semibold text-red-800 bg-red-50 border border-red-300 p-3.5 rounded-xl">
                {error}
              </p>
            )}
            {message && (
              <p className="text-sm font-semibold text-emerald-800 bg-emerald-50 border border-emerald-300 p-3.5 rounded-xl">
                {message}
              </p>
            )}

            {/* Submission Form */}
            <form onSubmit={handleSubmitPhase} className="qrx-dash-form-box p-4 sm:p-5 space-y-4">
              {currentProgress?.status !== 'Passed' && (
                <div className="space-y-2 text-xs font-medium text-[#0a1526]">
                  <p className="font-extrabold uppercase tracking-wider">Pre-Submission Checklist</p>
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input type="checkbox" required className="accent-[#f05a40] w-4 h-4" />
                    <span>My project code is pushed to GitHub</span>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input type="checkbox" required className="accent-[#f05a40] w-4 h-4" />
                    <span>I added a README.md explaining my solution</span>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input type="checkbox" required className="accent-[#f05a40] w-4 h-4" />
                    <span>The repository visibility is set to Public</span>
                  </label>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold uppercase tracking-wider text-[#0a1526]">
                  GitHub Repository URL
                </label>
                <input
                  type="url"
                  required
                  disabled={currentProgress?.status === 'Passed'}
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  className="w-full qrx-input-luxe rounded-xl px-4 py-2.5 text-sm disabled:bg-slate-100"
                />
              </div>

              {currentProgress?.status !== 'Passed' && (
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="qrx-btn-coral-luxe px-6 py-3 rounded-xl text-sm font-bold disabled:opacity-50 cursor-pointer"
                  >
                    {submitting
                      ? 'Uploading...'
                      : currentProgress?.status === 'Rejected'
                      ? `Resubmit Phase ${activePhase} →`
                      : `Submit Phase ${activePhase} →`}
                  </button>
                  {submitting && <UploadIndicator label={`Submitting Phase ${activePhase}...`} />}
                </div>
              )}
            </form>
          </div>
        </section>
      )}
      <ThankYouPopup
        open={showThankYou}
        title="Submission Received!"
        message={message || `Phase ${activePhase} has been submitted successfully.`}
        durationMs={5000}
        onClose={() => setShowThankYou(false)}
      />
    </div>
  );
}
