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
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <h1 className="text-2xl font-bold">Student Enrollments &amp; Phases ({filtered.length})</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Phase 1 starts unlocked on enrollment. Inspect submitted GitHub links, and approve,
            reject, or manually unlock phases.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-wrap gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name, email, or internship..."
            className="flex-1 min-w-[200px] border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
          <select
            value={phaseFilter}
            onChange={(e) => setPhaseFilter(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
          >
            <option value="All">All Phases</option>
            <option value="Locked">Locked</option>
            <option value="Unlocked">Unlocked</option>
            <option value="Pending Review">Pending Review</option>
            <option value="Passed">Passed</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        {err && <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded-lg">{err}</p>}
        {msg && <p className="text-sm text-green-700 bg-green-50 border border-green-200 p-3 rounded-lg">{msg}</p>}

        {filtered.length === 0 ? (
          <p className="bg-white border border-slate-200 rounded-xl p-5 text-sm text-slate-600">
            No matching student enrollments found.
          </p>
        ) : (
          <div className="space-y-4">
            {filtered.map((enr, idx) => (
              <div key={enr._id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 shadow-sm">
                <div className="flex flex-wrap justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-start gap-3">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-900 text-white text-xs font-bold shrink-0">
                      {idx + 1}
                    </span>
                    <div>
                      <p className="font-bold text-base text-slate-900">{enr.internshipId?.title}</p>
                      <p className="text-xs text-slate-600">
                        {enr.studentId?.name} ({enr.studentId?.email}) • {enr.studentId?.college}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs bg-slate-100 px-2.5 py-1 rounded-full h-fit font-semibold">
                    {enr.status}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {enr.phases.map((p) => {
                    const key = `${enr._id}_${p.phaseNumber}`;
                    return (
                      <div key={p.phaseNumber} className="border border-slate-200 rounded-lg p-3.5 text-sm space-y-2 bg-slate-50/50">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-900">Phase {p.phaseNumber}</span>
                          <span
                            className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                              p.status === 'Passed'
                                ? 'bg-green-100 text-green-800'
                                : p.status === 'Rejected'
                                ? 'bg-red-100 text-red-800'
                                : p.status === 'Pending Review'
                                ? 'bg-amber-100 text-amber-800'
                                : p.status === 'Unlocked'
                                ? 'bg-cyan-100 text-cyan-800'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {p.status}
                          </span>
                        </div>

                        {p.githubUrl ? (
                          <div className="flex flex-wrap gap-4 text-xs">
                            <a href={p.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center bg-cyan-50 border border-cyan-200 text-cyan-800 px-2.5 py-1 rounded-md hover:bg-cyan-100 font-medium">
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
                            placeholder="Comment (required if rejecting)"
                            value={comments[key] || ''}
                            onChange={(e) => setComments({ ...comments, [key]: e.target.value })}
                            className="flex-1 min-w-[200px] border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                          />
                          {['Repository is private', 'Empty / starter repo only', 'Missing README'].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setComments({ ...comments, [key]: preset })}
                              className="bg-slate-100 hover:bg-cyan-50 text-slate-700 border border-slate-200 px-2 py-1 rounded text-[11px] cursor-pointer"
                            >
                              {preset}
                            </button>
                          ))}
                          {p.status === 'Locked' && (
                            <button
                              type="button"
                              onClick={() => handleReview(enr._id, p.phaseNumber, 'unlock')}
                              className="bg-cyan-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer hover:bg-cyan-700"
                            >
                              Unlock Phase
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleReview(enr._id, p.phaseNumber, 'approve')}
                            className="bg-green-700 text-white px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer hover:bg-green-800"
                          >
                            Approve Phase
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReview(enr._id, p.phaseNumber, 'reject')}
                            className="bg-red-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer hover:bg-red-700"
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
