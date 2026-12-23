'use client';

import { useEffect, useMemo, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { apiFetch, API_BASE } from '../../../lib/api';
import { showToast } from '../../../components/Toast';
import { TableSkeleton } from '../../../components/Skeleton';

export default function AdminStudentsPage() {
  const [allStudents, setAllStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [runningReminders, setRunningReminders] = useState(false);
  const [err, setErr] = useState('');

  async function handleRunReminders() {
    setRunningReminders(true);
    try {
      const data = await apiFetch('/admin/reminders/run', { method: 'POST' });
      showToast(data.message || 'Reminders checked.');
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setRunningReminders(false);
    }
  }

  async function loadStudents() {
    setLoading(true);
    setErr('');
    try {
      const data = await apiFetch('/admin/students');
      setAllStudents(data.students || []);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStudents();
  }, []);

  const students = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allStudents;
    return allStudents.filter(
      (st) =>
        (st.name || '').toLowerCase().includes(q) ||
        (st.email || '').toLowerCase().includes(q) ||
        (st.phone || '').toLowerCase().includes(q) ||
        (st.college || '').toLowerCase().includes(q)
    );
  }, [allStudents, search]);

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="bg-white border border-cyan-100 rounded-2xl p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#0e2a33]">Registered Students ({students.length})</h1>
            <p className="text-sm text-slate-600 mt-1">
              Directory of student accounts, email verification status, enrollments, and issued certificates.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleRunReminders}
              disabled={runningReminders}
              className="bg-cyan-600 text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-cyan-700 disabled:opacity-50 cursor-pointer"
            >
              {runningReminders ? 'Checking...' : 'Run 3-Day Reminders'}
            </button>
            <a
              href={`${API_BASE}/admin/students/export`}
              className="bg-[#0e2a33] text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-[#164e63]"
            >
              Export Students CSV
            </a>
          </div>
        </div>

        <form
          onSubmit={(e) => e.preventDefault()}
          className="bg-white border border-cyan-100 rounded-xl p-4 shadow-xs flex flex-wrap gap-3"
        >
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, phone, or college..."
            className="flex-1 min-w-[220px] border border-cyan-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-cyan-500"
          />
          <button
            type="submit"
            className="bg-cyan-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-cyan-700 cursor-pointer"
          >
            Search
          </button>
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="bg-slate-100 text-slate-700 px-3 py-2 rounded-lg text-sm hover:bg-slate-200 cursor-pointer"
            >
              Reset
            </button>
          )}
        </form>

        {err && <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded-lg">{err}</p>}

        <div className="bg-white border border-cyan-100 rounded-xl shadow-xs overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-cyan-50/70 border-b border-cyan-100 text-xs uppercase text-cyan-900">
              <tr>
                <th className="p-3">S.No.</th>
                <th className="p-3">Student</th>
                <th className="p-3">Phone</th>
                <th className="p-3">College</th>
                <th className="p-3">Verified</th>
                <th className="p-3">Enrollments</th>
                <th className="p-3">Certificates</th>
                <th className="p-3">Referrals</th>
                <th className="p-3">Coins / Streak</th>
                <th className="p-3">Joined</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={10} className="p-0">
                    <TableSkeleton rows={6} />
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-6 text-center text-slate-500">
                    No students found.
                  </td>
                </tr>
              ) : (
                students.map((st, idx) => (
                  <tr key={st._id} className="border-b border-slate-100 hover:bg-cyan-50/30">
                    <td className="p-3 text-slate-500 font-medium">{idx + 1}</td>
                    <td className="p-3">
                      <p className="font-semibold text-[#0e2a33]">{st.name}</p>
                      <p className="text-xs text-slate-500">{st.email}</p>
                    </td>
                    <td className="p-3 text-xs text-slate-700">{st.phone}</td>
                    <td className="p-3 text-xs text-slate-700">{st.college}</td>
                    <td className="p-3">
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                          st.isEmailVerified
                            ? 'bg-green-100 text-green-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {st.isEmailVerified ? 'Verified' : 'Pending OTP'}
                      </span>
                    </td>
                    <td className="p-3 font-semibold text-cyan-800">{st.enrollmentsCount}</td>
                    <td className="p-3 font-semibold text-emerald-700">{st.certificatesCount}</td>
                    <td className="p-3 text-xs">
                      <span className="font-mono font-semibold text-cyan-900">{st.referralCode || '-'}</span>
                      <span className="ml-1.5 text-slate-500">({st.referralCount || 0})</span>
                    </td>
                    <td className="p-3 text-xs font-semibold text-amber-800">
                      {st.coins || 0} coins • {st.loginStreak || 0}d
                    </td>
                    <td className="p-3 text-xs text-slate-500">
                      {new Date(st.createdAt).toLocaleDateString('en-IN')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
