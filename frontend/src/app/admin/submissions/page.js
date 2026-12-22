'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { apiFetch } from '../../../lib/api';

export default function AdminSubmissionsPage() {
  const [enrollments, setEnrollments] = useState([]);
  const [comments, setComments] = useState({});
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function loadSubmissions() {
    try {
      const d = await apiFetch('/admin/submissions');
      setEnrollments(d.enrollments || []);
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    loadSubmissions();
  }, []);

  async function handleReview(enrollmentId, phaseNumber, action) {
    setMsg('');
    setErr('');
    const key = `${enrollmentId}_${phaseNumber}`;
    try {
      const res = await apiFetch(
        `/admin/submissions/${enrollmentId}/phases/${phaseNumber}/review`,
        {
          method: 'POST',
          body: JSON.stringify({ action, comment: comments[key] || '' }),
        }
      );
      setMsg(res.message);
      await loadSubmissions();
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Student Phase Submissions</h1>
        {err && <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded">{err}</p>}
        {msg && <p className="text-sm text-green-700 bg-green-50 border border-green-200 p-3 rounded">{msg}</p>}

        {enrollments.length === 0 ? (
          <p className="bg-white border border-slate-200 rounded p-5 text-sm text-slate-600">
            No phase submissions yet.
          </p>
        ) : (
          <div className="space-y-4">
            {enrollments.map((enr) => (
              <div key={enr._id} className="bg-white border border-slate-200 rounded p-5 space-y-3">
                <div className="flex flex-wrap justify-between gap-2 border-b border-slate-100 pb-2">
                  <div>
                    <p className="font-bold text-base">{enr.internshipId?.title}</p>
                    <p className="text-xs text-slate-600">
                      {enr.studentId?.name} ({enr.studentId?.email}) • {enr.studentId?.college}
                    </p>
                  </div>
                  <span className="text-xs bg-slate-100 px-2 py-1 rounded h-fit">{enr.status}</span>
                </div>

                <div className="space-y-2">
                  {enr.phases
                    .filter((p) => p.githubUrl || p.youtubeUrl)
                    .map((p) => {
                      const key = `${enr._id}_${p.phaseNumber}`;
                      return (
                        <div key={p.phaseNumber} className="border border-slate-200 rounded p-3 text-sm space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold">Phase {p.phaseNumber}</span>
                            <span className="text-xs px-2 py-0.5 rounded bg-slate-100">{p.status}</span>
                          </div>
                          <div className="flex flex-wrap gap-4 text-xs">
                            <a href={p.githubUrl} target="_blank" rel="noreferrer" className="text-blue-700 underline">
                              GitHub Repo
                            </a>
                            <a href={p.youtubeUrl} target="_blank" rel="noreferrer" className="text-blue-700 underline">
                              YouTube Demo
                            </a>
                          </div>
                          <div className="flex flex-wrap gap-2 items-center pt-1">
                            <input
                              type="text"
                              placeholder="Review comment (required if rejecting)"
                              value={comments[key] || ''}
                              onChange={(e) => setComments({ ...comments, [key]: e.target.value })}
                              className="flex-1 min-w-[200px] border border-slate-300 rounded px-2.5 py-1 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => handleReview(enr._id, p.phaseNumber, 'approve')}
                              className="bg-green-700 text-white px-3 py-1 rounded text-xs cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReview(enr._id, p.phaseNumber, 'reject')}
                              className="bg-red-600 text-white px-3 py-1 rounded text-xs cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
