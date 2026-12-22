'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { apiFetch } from '../../../lib/api';

export default function AdminSubmissionsPage() {
  const [enrollments, setEnrollments] = useState([]);
  const [search, setSearch] = useState('');
  const [phaseFilter, setPhaseFilter] = useState('All');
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

  const filtered = enrollments.filter((enr) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (enr.studentId?.name || '').toLowerCase().includes(q) ||
      (enr.studentId?.email || '').toLowerCase().includes(q) ||
      (enr.internshipId?.title || '').toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (phaseFilter === 'All') return true;
    return enr.phases.some((p) => p.status === phaseFilter);
  });

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">All Student Enrollments &amp; Phases ({filtered.length})</h1>
          <p className="text-sm text-slate-600">
            Inspect every student&apos;s Phase 1, Phase 2, and Phase 3 progress, GitHub links, and
            approve or reject phases.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded p-4 flex flex-wrap gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name, email, or internship..."
            className="flex-1 min-w-[200px] border border-slate-300 rounded px-3 py-1.5 text-sm"
          />
          <select
            value={phaseFilter}
            onChange={(e) => setPhaseFilter(e.target.value)}
            className="border border-slate-300 rounded px-3 py-1.5 text-sm"
          >
            <option value="All">All Phases</option>
            <option value="Pending Review">Pending Review</option>
            <option value="Passed">Passed</option>
            <option value="Rejected">Rejected</option>
            <option value="Unlocked">Unlocked (Not Submitted)</option>
            <option value="Locked">Locked</option>
          </select>
        </div>

        {err && <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded">{err}</p>}
        {msg && <p className="text-sm text-green-700 bg-green-50 border border-green-200 p-3 rounded">{msg}</p>}

        {filtered.length === 0 ? (
          <p className="bg-white border border-slate-200 rounded p-5 text-sm text-slate-600">
            No matching student enrollments found.
          </p>
        ) : (
          <div className="space-y-4">
            {filtered.map((enr) => (
              <div key={enr._id} className="bg-white border border-slate-200 rounded-lg p-5 space-y-3 shadow-sm">
                <div className="flex flex-wrap justify-between gap-2 border-b border-slate-100 pb-2">
                  <div>
                    <p className="font-bold text-base">{enr.internshipId?.title}</p>
                    <p className="text-xs text-slate-600">
                      {enr.studentId?.name} ({enr.studentId?.email}) • {enr.studentId?.college}
                    </p>
                  </div>
                  <span className="text-xs bg-slate-100 px-2.5 py-1 rounded h-fit font-medium">
                    {enr.status}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {enr.phases.map((p) => {
                    const key = `${enr._id}_${p.phaseNumber}`;
                    return (
                      <div key={p.phaseNumber} className="border border-slate-200 rounded p-3 text-sm space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">Phase {p.phaseNumber}</span>
                          <span
                            className={`text-xs px-2 py-0.5 rounded font-medium ${
                              p.status === 'Passed'
                                ? 'bg-green-100 text-green-800'
                                : p.status === 'Rejected'
                                ? 'bg-red-100 text-red-800'
                                : p.status === 'Pending Review'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {p.status}
                          </span>
                        </div>

                        {p.githubUrl ? (
                          <div className="flex flex-wrap gap-4 text-xs">
                            <a href={p.githubUrl} target="_blank" rel="noreferrer" className="text-blue-700 underline">
                              GitHub: {p.githubUrl}
                            </a>
                            {p.submittedAt && (
                              <span className="text-slate-500">
                                Submitted: {new Date(p.submittedAt).toLocaleString()}
                              </span>
                            )}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400">No GitHub link submitted yet.</p>
                        )}

                        {p.adminComment && (
                          <p className="text-xs text-slate-600">
                            <strong>Admin Comment:</strong> {p.adminComment}
                          </p>
                        )}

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
                            Approve Phase
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReview(enr._id, p.phaseNumber, 'reject')}
                            className="bg-red-600 text-white px-3 py-1 rounded text-xs cursor-pointer"
                          >
                            Reject Phase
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
