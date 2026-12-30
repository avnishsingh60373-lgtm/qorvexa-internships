'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { apiFetch } from '../../../lib/api';

export default function AdminSubmissionsPage() {
  const [enrollments, setEnrollments] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    apiFetch('/admin/submissions')
      .then((d) => setEnrollments(d.enrollments || []))
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = enrollments.filter((enr) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (enr.studentId?.name || '').toLowerCase().includes(q) ||
      (enr.studentId?.email || '').toLowerCase().includes(q) ||
      (enr.studentId?.college || '').toLowerCase().includes(q) ||
      (enr.internshipId?.title || '').toLowerCase().includes(q) ||
      (enr.internshipId?.category || '').toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (statusFilter === 'All') return true;
    return enr.status === statusFilter;
  });

  const completedCount = enrollments.filter((e) => e.status === 'Completed').length;
  const inProgressCount = enrollments.length - completedCount;

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="relative overflow-hidden rounded-2xl p-6 sm:p-7 shadow-xl border border-white/15 bg-gradient-to-br from-[#0a1526] via-[#0e2a33] to-[#115e59] text-white flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-block text-[10px] font-bold uppercase tracking-[0.14em] px-2.5 py-1 rounded-full bg-white/15 text-cyan-200">
              Admin-Only Overview • Auto-Approved GitHub Tracks
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Student Enrollments ({filtered.length})
            </h1>
            <p className="text-xs sm:text-sm text-slate-200 max-w-2xl">
              Students submit valid public GitHub repository links for automatic approval.
              Free preview access is restricted to Admin only.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="px-3.5 py-1.5 rounded-full bg-cyan-400/20 text-cyan-100 border border-cyan-300/30">
              In Progress: {inProgressCount}
            </span>
            <span className="px-3.5 py-1.5 rounded-full bg-emerald-400/20 text-emerald-100 border border-emerald-300/30">
              Completed: {completedCount}
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-wrap gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name, email, college, or internship..."
            className="flex-1 min-w-[220px] border-2 border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-cyan-600"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border-2 border-slate-300 rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-900 focus:outline-none focus:border-cyan-600"
          >
            <option value="All">All Enrollments</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>
        </div>

        {err && (
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 p-3.5 rounded-xl font-medium">
            {err}
          </p>
        )}

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
            Loading student enrollments...
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-600">
            No matching student enrollments found.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((enr, idx) => {
              const passedCount = (enr.phases || []).filter((p) => p.status === 'Passed').length;
              const githubLinks = (enr.phases || [])
                .map((p) => p.githubUrl)
                .filter(Boolean);
              const uniqueLinks = Array.from(new Set(githubLinks));
              const pct = Math.round((passedCount / 3) * 100);

              return (
                <div
                  key={enr._id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-slate-900 text-white text-xs font-extrabold shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-extrabold text-base text-slate-900 truncate">
                            {enr.internshipId?.title || 'Internship'}
                          </p>
                          {enr.internshipId?.category && (
                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-cyan-50 text-cyan-800 border border-cyan-100">
                              {enr.internshipId.category}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-700 font-medium">
                          {enr.studentId?.name || 'Student'} ({enr.studentId?.email || '—'})
                          {enr.studentId?.college ? ` • ${enr.studentId.college}` : ''}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Enrolled:{' '}
                          {new Date(enr.enrolledAt || enr.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <span
                        className={`text-xs px-3 py-1 rounded-full font-bold ${
                          enr.status === 'Completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-sky-100 text-sky-800'
                        }`}
                      >
                        {enr.status}
                      </span>
                      <div className="flex items-center gap-2">
                        <div className="w-24 h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              pct === 100 ? 'bg-emerald-500' : 'bg-cyan-500'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold text-slate-700">
                          {passedCount}/3 Auto-Approved
                        </span>
                      </div>
                    </div>
                  </div>

                  {uniqueLinks.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                        GitHub Links:
                      </span>
                      {uniqueLinks.map((url) => (
                        <a
                          key={url}
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center bg-slate-50 border border-slate-200 text-cyan-800 px-2.5 py-1 rounded-lg text-xs font-semibold hover:bg-cyan-50 hover:border-cyan-200 transition truncate max-w-full"
                        >
                          {url}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
