'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiFetch, API_BASE } from '../../../../lib/api';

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
    if (id) loadEnrollment();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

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
      await loadEnrollment();
    } catch (err) {
      setError(err.message);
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
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link href="/dashboard" className="text-sm text-blue-700 hover:underline">
            ← Back to Dashboard
          </Link>
          <h1 className="text-2xl font-bold mt-1">{internship.title}</h1>
          <p className="text-xs text-slate-500">
            Review Mode: {manualReview ? 'Manual Admin Review' : 'Automatic Validation'}
          </p>
        </div>

        {enrollment.allPhasesPassed ? (
          certificate ? (
            <a
              href={`${API_BASE}/student/certificates/${certificate._id}/download`}
              className="bg-green-700 text-white px-4 py-2 rounded text-sm font-medium hover:bg-green-800"
            >
              Download Certificate PDF
            </a>
          ) : (
            <Link
              href={`/dashboard/enrollments/${id}/payment`}
              className="bg-blue-700 text-white px-4 py-2 rounded text-sm font-medium hover:bg-blue-800"
            >
              {payment ? `Payment (${payment.status})` : `Unlock Certificate (Rs ${feeInr})`}
            </Link>
          )
        ) : (
          <span className="text-xs bg-slate-100 text-slate-600 px-3 py-1.5 rounded">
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
              className={`p-3 rounded-lg border text-left ${
                isActive ? 'border-blue-700 bg-blue-50' : 'border-slate-200 bg-white'
              } ${isLocked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-blue-400'}`}
            >
              <p className="text-xs font-bold">Phase {p.phaseNumber}</p>
              <p className="text-xs text-slate-600">{p.status}</p>
            </button>
          );
        })}
      </div>

      {/* Active Phase Content */}
      {currentProgress?.status === 'Locked' ? (
        <div className="bg-slate-100 border border-slate-200 rounded-lg p-6 text-sm text-slate-600">
          Phase {activePhase} is locked. Complete Phase {activePhase - 1} first.
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <p className="text-xs font-semibold text-blue-700 uppercase">
                Phase {activePhase}
              </p>
              <h2 className="text-lg font-bold">{currentDef?.title}</h2>
            </div>
            <span className="text-xs px-2.5 py-1 rounded font-medium bg-slate-100">
              {currentProgress?.status}
            </span>
          </div>

          {/* Admin-Provided Tutorial Video (Hindi / English) */}
          <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-lg p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-slate-900">
                Step 1: Watch Tutorial Video (Hindi / English) &amp; Build Project
              </p>
              {(hindiId || englishId) && (
                <div className="flex gap-2 text-xs">
                  {hindiId && (
                    <button
                      type="button"
                      onClick={() => setVideoLang('hindi')}
                      className={`px-3 py-1 rounded font-medium cursor-pointer ${
                        videoLang === 'hindi' || !englishId
                          ? 'bg-blue-700 text-white'
                          : 'bg-white border border-slate-300 text-slate-700'
                      }`}
                    >
                      Hindi
                    </button>
                  )}
                  {englishId && (
                    <button
                      type="button"
                      onClick={() => setVideoLang('english')}
                      className={`px-3 py-1 rounded font-medium cursor-pointer ${
                        videoLang === 'english' || !hindiId
                          ? 'bg-blue-700 text-white'
                          : 'bg-white border border-slate-300 text-slate-700'
                      }`}
                    >
                      English
                    </button>
                  )}
                </div>
              )}
            </div>
            {activeVideoId ? (
              <div className="aspect-video w-full max-w-2xl bg-black rounded overflow-hidden border border-slate-200">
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
                No Hindi or English YouTube tutorial has been added for this phase yet. Admin can
                paste the YouTube links in <strong>Admin → Internships → Edit</strong>.
              </p>
            )}
          </div>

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
            <div>
              <label className="block text-sm font-medium mb-1">
                Step 2: Submit Your GitHub Repository URL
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
                className="bg-blue-700 text-white px-5 py-2.5 rounded text-sm font-medium hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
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
