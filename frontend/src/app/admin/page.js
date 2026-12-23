'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AdminShell from '../../components/AdminShell';
import { apiFetch } from '../../lib/api';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [dailyTrend, setDailyTrend] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/admin/dashboard')
      .then((d) => {
        setStats(d.stats);
        setDailyTrend(d.dailyTrend || []);
      })
      .catch((err) => setError(err.message));
  }, []);

  const cards = stats
    ? [
        { label: 'Verified Students', value: stats.students, accent: 'border-l-cyan-600', color: 'text-[#0e2a33]' },
        { label: 'Total Enrollments', value: stats.enrollments, accent: 'border-l-teal-600', color: 'text-[#0e2a33]' },
        { label: 'Completed All 3 Phases', value: stats.completions, accent: 'border-l-emerald-600', color: 'text-emerald-700' },
        { label: 'Pending Payments', value: stats.pendingPayments, accent: 'border-l-amber-500', color: 'text-amber-600' },
        { label: 'Free Certificates', value: stats.freeCertificates, accent: 'border-l-purple-600', color: 'text-purple-700' },
        { label: 'Total Revenue (INR)', value: `Rs ${stats.totalRevenue}`, accent: 'border-l-green-600', color: 'text-green-700' },
      ]
    : [];

  return (
    <AdminShell>
      <div className="space-y-6">
        <div
          className="text-white rounded-2xl p-6 shadow-md border border-cyan-500/40"
          style={{ background: 'linear-gradient(135deg, #0e7490 0%, #06b6d4 100%)' }}
        >
          <h1 className="text-2xl font-extrabold">Admin Dashboard</h1>
          <p className="text-xs text-slate-200 mt-1">
            Overview of students, phase approvals, payments, and issued certificates.
          </p>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        {!stats ? (
          <p className="text-sm text-slate-600">Loading statistics...</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {cards.map((c) => (
              <div
                key={c.label}
                className={`bg-white border border-slate-200 rounded-xl p-5 shadow-sm border-l-4 ${c.accent}`}
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {c.label}
                </p>
                <p className={`text-3xl font-extrabold mt-2 ${c.color}`}>{c.value}</p>
              </div>
            ))}
          </div>
        )}

        <div className="bg-white border border-cyan-100 rounded-xl p-5 shadow-sm flex flex-wrap gap-3 text-sm">
          <Link href="/admin/submissions" className="bg-cyan-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-cyan-700 shadow-xs">
            Unlock / Review Phases
          </Link>
          <Link href="/admin/payments" className="bg-[#0e2a33] text-white px-4 py-2 rounded-lg font-medium hover:bg-[#164e63] shadow-xs">
            Verify Payments
          </Link>
          <Link href="/admin/certificates" className="bg-cyan-50 border border-cyan-200 text-cyan-800 px-4 py-2 rounded-lg font-medium hover:bg-cyan-100">
            Certificates &amp; Graph
          </Link>
          <Link href="/admin/free-certificate" className="bg-cyan-50 border border-cyan-200 text-cyan-800 px-4 py-2 rounded-lg font-medium hover:bg-cyan-100">
            + Free Certificate
          </Link>
          <Link href="/admin/messages" className="bg-cyan-50 border border-cyan-200 text-cyan-800 px-4 py-2 rounded-lg font-medium hover:bg-cyan-100">
            Contact Inbox
          </Link>
        </div>

        {dailyTrend.length > 0 && (
          <div className="bg-white border border-cyan-100 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-[#0e2a33]">7-Day Activity Trend</h2>
                <p className="text-xs text-slate-500">Daily student enrollments and verified revenue (INR)</p>
              </div>
              <div className="flex items-center gap-4 text-xs font-medium">
                <span className="flex items-center gap-1.5 text-cyan-800">
                  <span className="w-3 h-3 rounded bg-cyan-500 inline-block" /> Enrollments
                </span>
                <span className="flex items-center gap-1.5 text-emerald-800">
                  <span className="w-3 h-3 rounded bg-emerald-500 inline-block" /> Revenue (Rs)
                </span>
              </div>
            </div>

            {(() => {
              const maxEnroll = Math.max(1, ...dailyTrend.map((d) => d.enrollments));
              const maxRev = Math.max(1, ...dailyTrend.map((d) => d.revenue));
              return (
                <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-44 pt-4 border-t border-cyan-50">
                  {dailyTrend.map((d) => {
                    const eH = Math.max(6, Math.round((d.enrollments / maxEnroll) * 100));
                    const rH = Math.max(6, Math.round((d.revenue / maxRev) * 100));
                    return (
                      <div key={d.date} className="flex flex-col items-center gap-2 h-full justify-end">
                        <div className="flex items-end gap-1.5 h-28 w-full justify-center">
                          <div
                            title={`${d.enrollments} enrollments`}
                            className="w-3 sm:w-4 bg-cyan-500 rounded-t-md"
                            style={{ height: `${eH}%` }}
                          />
                          <div
                            title={`Rs ${d.revenue}`}
                            className="w-3 sm:w-4 bg-emerald-500 rounded-t-md"
                            style={{ height: `${rH}%` }}
                          />
                        </div>
                        <div className="text-center leading-tight">
                          <p className="text-[11px] font-semibold text-slate-700">{d.label}</p>
                          <p className="text-[10px] text-slate-500">
                            {d.enrollments} / ₹{d.revenue}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
