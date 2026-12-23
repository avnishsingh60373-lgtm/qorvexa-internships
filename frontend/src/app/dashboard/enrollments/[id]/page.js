'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiFetch, API_BASE } from '../../../../lib/api';
import { showToast } from '../../../../components/Toast';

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

export default function EnrollmentWorkspacePage() {
  const { id } = useParams();
  const router = useRouter();
  const [data, setData] = useState(null);
  const [activePhase, setActivePhase] = useState(1);
  const [videoLang, setVideoLang] = useState('hindi');
  const [githubUrl, setGithubUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadEnrollment() {
    try {
      const res = await apiFetch(`/student/enrollments/${id}`);
      setData(res);
      const phases = res.enrollment.phases;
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
    } catch {
      // ignore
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
      showToast(res.message, 'success');
      await loadEnrollment();
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p className="text-sm text-slate-600">Loading workspace...</p>;
  if (!data) return <p className="text-sm text-red-600">{error || 'Enrollment not found.'}</p>;

  const { enrollment, payment, certificate, manualReview, feeInr } = data;
  const internship = enrollment.internshipId;
  const currentProgress = enrollment.phases.find((p) => p.phaseNumber === activePhase);
  const currentDef = internship.phases.find((p) => p.phaseNumber === activePhase);

  const hindiId = parseYouTubeId(currentDef?.youtubeUrlHindi);
  const englishId = parseYouTubeId(currentDef?.youtubeUrlEnglish);
  const activeVideoId =
    videoLang === 'hindi' ? hindiId || englishId : englishId || hindiId;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link href="/dashboard" className="text-sm text-cyan-700 font-medium hover:underline">
            ← Back to Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">{internship.title}</h1>
        </div>

        {enrollment.allPhasesPassed ? (
          certificate ? (
            <a
              href={`${API_BASE}/student/certificates/${certificate._id}/download`}
              className="bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-800 shadow-sm"
            >
              Download Certificate PDF
            </a>
          ) : (
            <Link
              href={`/dashboard/enrollments/${id}/payment`}
              className="bg-cyan-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-cyan-700 shadow-sm"
            >
              {payment ? `Payment (${payment.status})` : `Unlock Certificate (Rs ${feeInr})`}
            </Link>
          )
        ) : (
          <span className="text-xs bg-cyan-50 border border-cyan-200 text-cyan-800 px-3 py-1.5 rounded-lg font-medium">
            Complete all 3 phases to unlock Payment
          </span>
        )}
      </div>

      {/* Phase Tabs */}
      <div className="grid grid-cols-3 gap-3">
        {enrollment.phases.map((p) => {
          const isLocked = p.status === 'Locked';
          const isActive = activePhase === p.phaseNumber;
          return (
            <button
              key={p.phaseNumber}
              type="button"
              disabled={isLocked}
              onClick={() => selectPhase(p.phaseNumber)}
              className={`p-3.5 rounded-xl border text-left ${
                isActive ? 'border-cyan-600 bg-cyan-50 shadow-sm' : 'border-cyan-100 bg-white'
              } ${isLocked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-cyan-400'}`}
            >
              <p className="text-xs font-bold text-slate-900">Phase {p.phaseNumber}</p>
              <p className="text-xs text-cyan-700 font-medium">{p.status}</p>
            </button>
          );
        })}
      </div>

      {/* Active Phase Content */}
      {currentProgress?.status === 'Locked' ? (
        <div className="bg-white border border-cyan-100 rounded-xl p-6 text-sm text-slate-700 shadow-sm">
          {activePhase === 1
            ? 'Phase 1 is locked. Please wait for the administrator to unlock Phase 1 for your enrollment.'
            : `Phase ${activePhase} is locked. Complete Phase ${activePhase - 1} first.`}
        </div>
      ) : (
        <div className="bg-white border border-cyan-100 rounded-2xl p-6 space-y-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <p className="text-xs font-bold text-cyan-700 uppercase tracking-wide">
                Phase {activePhase}
              </p>
              <h2 className="text-lg font-bold text-slate-900">{currentDef?.title}</h2>
            </div>
            <span className="text-xs px-3 py-1 rounded-full font-semibold bg-cyan-50 text-cyan-800">
              {currentProgress?.status}
            </span>
          </div>

          {/* Admin-Provided Tutorial Video (Hindi / English) */}
          <div className="space-y-3 bg-cyan-50/50 border border-cyan-100 rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-slate-900">
                Tutorial Video
              </p>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    const key = `qrx_watched_${id}_p${activePhase}`;
                    const next = localStorage.getItem(key) !== '1';
                    localStorage.setItem(key, next ? '1' : '0');
                    setMessage(next ? `Phase ${activePhase} video marked as watched.` : '');
                  }}
                  className="px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800 font-medium hover:bg-emerald-100 cursor-pointer"
                >
                  ✓ Mark Video Watched
                </button>
                {(hindiId || englishId) && (
                  <>
                  {hindiId && (
                    <button
                      type="button"
                      onClick={() => changeVideoLang('hindi')}
                      className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
                        videoLang === 'hindi' || !englishId
                          ? 'bg-cyan-600 text-white shadow-sm'
                          : 'bg-white border border-slate-300 text-slate-700'
                      }`}
                    >
                      Hindi
                    </button>
                  )}
                  {englishId && (
                    <button
                      type="button"
                      onClick={() => changeVideoLang('english')}
                      className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
                        videoLang === 'english' || !hindiId
                          ? 'bg-cyan-600 text-white shadow-sm'
                          : 'bg-white border border-slate-300 text-slate-700'
                      }`}
                    >
                      English
                    </button>
                  )}
                  </>
                )}
              </div>
            </div>
            {activeVideoId ? (
              <div className="aspect-video w-full max-w-3xl mx-auto bg-black rounded-lg overflow-hidden border border-cyan-200 shadow-sm">
                <iframe
                  src={`https://www.youtube.com/embed/${activeVideoId}`}
                  title={`Phase ${activePhase} Tutorial Video`}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <p className="text-xs text-slate-600">
                No Hindi or English YouTube tutorial has been added for this phase yet.
              </p>
            )}
          </div>

          {currentDef?.question && (
            <div className="bg-cyan-50 border border-cyan-200 border-l-4 border-l-cyan-600 rounded-xl p-4 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-800">
                Phase {activePhase} Project Question (Answer by building your GitHub project)
              </p>
              <p className="text-sm font-semibold text-[#0e2a33] leading-relaxed">
                {currentDef.question}
              </p>
            </div>
          )}

          <div className="space-y-2 text-sm text-slate-700">
            <p>{currentDef?.taskDescription}</p>
            <p className="text-xs text-slate-500">
              <strong>Deliverables:</strong> {currentDef?.deliverables}
            </p>
          </div>

          {currentProgress?.status === 'Rejected' && currentProgress.adminComment && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded text-sm">
              <strong>Admin Feedback:</strong> {currentProgress.adminComment}
            </div>
          )}

          {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded">{error}</p>}
          {message && <p className="text-sm text-green-700 bg-green-50 border border-green-200 p-3 rounded">{message}</p>}

          <form onSubmit={handleSubmitPhase} className="space-y-4">
            {currentProgress?.status !== 'Passed' && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs text-slate-700">
                <p className="font-bold text-[#0e2a33]">Pre-Submission Checklist</p>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" required />
                  <span>My project code is pushed to GitHub</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" required />
                  <span>I added a README.md explaining my solution</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" required />
                  <span>The repository visibility is set to Public</span>
                </label>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium mb-1">
                GitHub Repository URL
              </label>
              <input
                type="url"
                required
                disabled={currentProgress?.status === 'Passed'}
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/username/project-repo"
                className="w-full border border-slate-300 rounded px-3 py-2 text-sm disabled:bg-slate-100"
              />
            </div>

            {currentProgress?.status !== 'Passed' && (
              <button
                type="submit"
                disabled={submitting}
                className="bg-cyan-600 text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-cyan-700 disabled:opacity-50 cursor-pointer shadow-sm"
              >
                {submitting
                  ? 'Submitting...'
                  : currentProgress?.status === 'Rejected'
                  ? `Resubmit Phase ${activePhase}`
                  : `Submit Phase ${activePhase}`}
              </button>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
