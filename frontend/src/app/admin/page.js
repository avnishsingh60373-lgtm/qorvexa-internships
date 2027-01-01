'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AdminShell from '../../components/AdminShell';
import AdminStatsCard from '../../components/AdminStatsCard';
import { BounceLoader } from '../../components/MotionPrimitives';
import { apiFetch, API_BASE } from '../../lib/api';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [dailyTrend, setDailyTrend] = useState([]);
  const [funnel, setFunnel] = useState([]);
  const [backups, setBackups] = useState([]);
  const [alerts, setAlerts] = useState(null);
  const [health, setHealth] = useState(null);
  const [backingUp, setBackingUp] = useState(false);
  const [error, setError] = useState('');

  async function loadDashboard() {
    try {
      const [d, b] = await Promise.all([
        apiFetch('/admin/dashboard'),
        apiFetch('/admin/backups').catch(() => ({ backups: [] })),
      ]);
      setStats(d.stats);
      setDailyTrend(d.dailyTrend || []);
      setFunnel(d.funnel || []);
      setAlerts(d.alerts || null);
      setHealth(d.health || null);
      setBackups(b.backups || []);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  async function handleRunBackup() {
    setBackingUp(true);
    try {
      await apiFetch('/admin/backups/run', { method: 'POST' });
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setBackingUp(false);
    }
  }

  const cards = stats
    ? [
        {
          label: 'Verified Students',
          value: stats.students,
          gradient: 'from-cyan-500 to-blue-600',
          iconPath: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8m14 14v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
          sublabel: 'Active student accounts',
        },
        {
          label: 'Total Enrollments',
          value: stats.enrollments,
          gradient: 'from-teal-500 to-emerald-600',
          iconPath: 'M4 7h16v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Zm4-3h8v3H8V4Z',
          sublabel: 'Tracks started',
        },
        {
          label: 'Completed All 3 Phases',
          value: stats.completions,
          gradient: 'from-emerald-500 to-green-600',
          iconPath: 'M20 6 9 17l-5-5',
          sublabel: 'Certificate-eligible',
        },
        {
          label: 'Pending Payments',
          value: stats.pendingPayments,
          gradient: 'from-amber-500 to-orange-600',
          iconPath: 'M12 8v4l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
          sublabel: 'Awaiting verification',
        },
        {
          label: 'Free Certificates',
          value: stats.freeCertificates,
          gradient: 'from-purple-500 to-pink-600',
          iconPath: 'M12 3l3.09 6.26L22 10.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 3z',
          sublabel: 'Issued free / streak',
        },
        {
          label: 'Total Revenue (INR)',
          value: `Rs ${stats.totalRevenue}`,
          gradient: 'from-[#ff6b4a] to-[#e11d48]',
          iconPath: 'M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
          sublabel: 'Verified payments',
        },
      ]
    : [];

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="relative overflow-hidden text-white rounded-2xl p-6 shadow-xl border border-white/15 qrx-tidewell-hero qrx-iris-in-1">
          <div className="pointer-events-none absolute inset-0 qrx-fluted-glass qrx-glass-shimmer-1 opacity-75" />
          <div className="relative">
            <h1 className="text-2xl font-extrabold qrx-text-track-1">Admin Dashboard</h1>
            <p className="text-xs text-slate-200 mt-1 qrx-adm-row-reveal-2">
              Overview of students, phase approvals, payments, and issued certificates.
            </p>
          </div>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        {!stats ? (
          <BounceLoader label="Loading dashboard stats..." />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {cards.map((c) => (
              <AdminStatsCard
                key={c.label}
                title={c.label}
                value={c.value}
                gradient={c.gradient}
                iconPath={c.iconPath}
                sublabel={c.sublabel}
              />
            ))}
          </div>
        )}

        <div className="bg-white border border-cyan-100 rounded-xl p-5 shadow-sm flex flex-wrap gap-3 text-sm qrx-card-rise-3d-2">
          <Link href="/admin/submissions" className="bg-cyan-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-cyan-700 shadow-xs qrx-cyan-orbit-2">
            Unlock / Review Phases
          </Link>
          <Link href="/admin/payments" className="bg-[#0e2a33] text-white px-4 py-2 rounded-lg font-medium hover:bg-[#164e63] shadow-xs qrx-coral-beam-3">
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
                  {dailyTrend.map((d, idx) => {
                    const eH = Math.max(6, Math.round((d.enrollments / maxEnroll) * 100));
                    const rH = Math.max(6, Math.round((d.revenue / maxRev) * 100));
                    return (
                      <div key={d.date} className="flex flex-col items-center gap-2 h-full justify-end">
                        <div className="flex items-end gap-1.5 h-28 w-full justify-center">
                          <div
                            title={`${d.enrollments} enrollments`}
                            className={`w-3 sm:w-4 bg-cyan-500 rounded-t-md qrx-adm-chart-grow-${idx + 1}`}
                            style={{ height: `${eH}%` }}
                          />
                          <div
                            title={`Rs ${d.revenue}`}
                            className={`w-3 sm:w-4 bg-emerald-500 rounded-t-md qrx-adm-chart-grow-${idx + 10}`}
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

        {/* Conversion Funnel Chart */}
        {funnel.length > 0 && (
          <div className="bg-white border border-cyan-100 rounded-2xl p-6 shadow-sm space-y-4">
            <div>
              <h2 className="text-lg font-bold text-[#0e2a33]">Student Conversion Funnel</h2>
              <p className="text-xs text-slate-500">Drop-off from registration through certification</p>
            </div>
            <div className="space-y-2.5">
              {(() => {
                const maxCount = Math.max(1, ...funnel.map((f) => f.count));
                return funnel.map((step, idx) => {
                  const pct = Math.round((step.count / maxCount) * 100);
                  return (
                    <div key={step.label} className={`grid grid-cols-12 items-center gap-3 text-xs qrx-adm-row-reveal-${(idx % 20) + 1}`}>
                      <span className="col-span-4 sm:col-span-3 font-medium text-slate-700 truncate">
                        {step.label}
                      </span>
                      <div className="col-span-6 sm:col-span-7 bg-cyan-50 rounded-full h-3 overflow-hidden">
                        <div
                          className={`h-full bg-gradient-to-r from-cyan-600 to-teal-500 rounded-full qrx-adm-bar-sweep-${idx + 1}`}
                          style={{ width: `${Math.max(step.count > 0 ? 4 : 0, pct)}%` }}
                        />
                      </div>
                      <span className="col-span-2 text-right font-bold text-[#0e2a33]">
                        {step.count} ({pct}%)
                      </span>
                    </div>
                  );
                });
              })()}
            </div>
          </div>
        )}

        {/* Daily Automated Database Backups */}
        <div className="bg-white border border-cyan-100 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#0e2a33]">Database Backups</h2>
              <p className="text-xs text-slate-500">
                Daily automatic snapshots saved to <code className="bg-slate-100 px-1 rounded">backups/</code>
              </p>
            </div>
            <button
              type="button"
              onClick={handleRunBackup}
              disabled={backingUp}
              className="bg-cyan-600 text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-cyan-700 disabled:opacity-50 cursor-pointer"
            >
              {backingUp ? 'Creating Backup...' : '+ Run Backup Now'}
            </button>
          </div>
          {backups.length === 0 ? (
            <p className="text-xs text-slate-500">No backup files found yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
              {backups.slice(0, 6).map((b, idx) => (
                <div key={b.filename} className={`flex items-center justify-between px-4 py-2.5 text-xs bg-white qrx-adm-row-reveal-${idx + 3}`}>
                  <div>
                    <p className="font-mono font-semibold text-[#0e2a33]">{b.filename}</p>
                    <p className="text-slate-500">
                      {(b.sizeBytes / 1024).toFixed(1)} KB • {new Date(b.updatedAt).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <a
                    href={`${API_BASE}/admin/backups/${encodeURIComponent(b.filename)}`}
                    className="bg-cyan-50 border border-cyan-200 text-cyan-800 px-3 py-1 rounded font-semibold hover:bg-cyan-100"
                  >
                    Download JSON
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Live System Health & Security Alerts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {health && (
            <div className="bg-white border border-cyan-100 rounded-2xl p-6 shadow-sm space-y-3">
              <h2 className="text-lg font-bold text-[#0e2a33]">System Health Status</h2>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                {[
                  { label: 'MongoDB Database', ok: health.mongoConnected, okText: 'Connected', failText: 'Offline' },
                  { label: 'SMTP Email', ok: health.smtpConfigured, okText: 'Configured', failText: 'Dev Console Mode' },
                  { label: 'Razorpay Gateway', ok: health.razorpayConfigured, okText: 'Configured', failText: 'Keys Missing' },
                  { label: 'Git Auto-Inspect', ok: health.autoInspect, okText: 'Enabled (Link Only)', failText: 'Manual' },
                ].map((item, idx) => (
                  <div key={item.label} className={`border border-slate-200 rounded-lg p-3 qrx-tilt-x-${idx + 1} qrx-card-interactive`}>
                    <p className="text-slate-500 font-medium">{item.label}</p>
                    <p className={`font-bold mt-1 ${item.ok ? 'text-emerald-700' : 'text-amber-600'}`}>
                      {item.ok ? item.okText : item.failText}
                    </p>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-slate-500">
                Last Backup: {health.lastBackupAt ? new Date(health.lastBackupAt).toLocaleString('en-IN') : 'None yet'}
              </p>
            </div>
          )}

          {alerts && (
            <div className="bg-white border border-cyan-100 rounded-2xl p-6 shadow-sm space-y-3">
              <h2 className="text-lg font-bold text-[#0e2a33]">Payment &amp; Security Alerts</h2>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className={`border border-amber-200 bg-amber-50/70 rounded-lg p-3 ${alerts.pendingPayments > 0 ? 'qrx-adm-alert-pulse-1' : 'qrx-adm-metric-pop-4'}`}>
                  <p className="text-amber-800 font-medium">Pending Manual Payments</p>
                  <p className="text-xl font-extrabold text-amber-700 mt-0.5">{alerts.pendingPayments}</p>
                </div>
                <div className={`border border-red-200 bg-red-50/70 rounded-lg p-3 ${alerts.rejectedPayments24h > 0 ? 'qrx-adm-alert-pulse-4' : 'qrx-adm-metric-pop-5'}`}>
                  <p className="text-red-800 font-medium">Rejected Payments (24h)</p>
                  <p className="text-xl font-extrabold text-red-700 mt-0.5">{alerts.rejectedPayments24h}</p>
                </div>
              </div>
              {alerts.recentSecurityEvents?.length > 0 ? (
                <ul className="space-y-1.5 text-xs">
                  {alerts.recentSecurityEvents.map((ev) => (
                    <li key={ev._id} className="flex justify-between border-b border-slate-100 py-1">
                      <span className="font-semibold text-slate-700">{ev.action}</span>
                      <span className="text-slate-500">{new Date(ev.createdAt).toLocaleDateString('en-IN')}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">No security lockouts or revocations logged.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
