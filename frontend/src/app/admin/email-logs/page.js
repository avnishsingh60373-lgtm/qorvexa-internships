'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { apiFetch } from '../../../lib/api';

const STATUS_STYLES = {
  sent: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  failed: 'bg-red-100 text-red-800 border-red-200',
  dev: 'bg-amber-100 text-amber-800 border-amber-200',
};

export default function AdminEmailLogsPage() {
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({ sent: 0, failed: 0, dev: 0, total: 0 });
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  async function loadLogs(nextStatus = filter) {
    setLoading(true);
    setErr('');
    try {
      const q = nextStatus === 'all' ? '' : `?status=${encodeURIComponent(nextStatus)}`;
      const d = await apiFetch(`/admin/email-logs${q}`);
      setLogs(d.logs || []);
      if (d.stats) setStats(d.stats);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadLogs(filter);
  }, [filter]);

  return (
    <AdminShell>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#0e2a33]">Email Delivery Logs</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Recipients are masked and OTP codes are automatically redacted for security.
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadLogs(filter)}
            className="bg-[#0e2a33] text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-cyan-700 cursor-pointer"
          >
            Refresh Logs
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          {[
            { label: 'Total Logged', value: stats.total, color: 'text-[#0a1526]' },
            { label: 'Delivered (SMTP)', value: stats.sent, color: 'text-emerald-700' },
            { label: 'Failed', value: stats.failed, color: 'text-red-700' },
            { label: 'Dev Mode', value: stats.dev, color: 'text-amber-700' },
          ].map((c) => (
            <div key={c.label} className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs">
              <p className={`text-2xl font-extrabold ${c.color}`}>{c.value}</p>
              <p className="text-[11px] font-semibold text-slate-500 mt-0.5">{c.label}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          {['all', 'sent', 'failed', 'dev'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 rounded-full font-bold capitalize cursor-pointer transition ${
                filter === tab
                  ? 'bg-[#0a1526] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {err && <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded-xl">{err}</p>}

        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 uppercase text-slate-600">
              <tr>
                <th className="p-3">Time</th>
                <th className="p-3">To (Masked)</th>
                <th className="p-3">Subject</th>
                <th className="p-3">Type</th>
                <th className="p-3">Status</th>
                <th className="p-3">Error / Info</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-500">
                    Loading email logs...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-500">
                    No email logs recorded yet. Future OTP, offer letter, certificate, and alert emails will appear here.
                  </td>
                </tr>
              ) : (
                logs.map((l) => (
                  <tr key={l._id} className="border-b border-slate-100 hover:bg-slate-50/70">
                    <td className="p-3 whitespace-nowrap text-slate-600">
                      {new Date(l.createdAt).toLocaleString('en-IN')}
                    </td>
                    <td className="p-3 font-mono text-slate-800">{l.toMasked}</td>
                    <td className="p-3 font-medium text-[#0a1526]">
                      {l.subjectSafe}
                      {l.hasAttachment && (
                        <span className="ml-1.5 inline-block text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                          PDF
                        </span>
                      )}
                    </td>
                    <td className="p-3 uppercase text-[10px] font-bold text-slate-500">{l.variant}</td>
                    <td className="p-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                          STATUS_STYLES[l.status] || 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {l.status}
                      </span>
                    </td>
                    <td className="p-3 text-slate-500 font-mono text-[11px] max-w-xs truncate">
                      {l.status === 'failed'
                        ? `${l.errorCode ? `[${l.errorCode}] ` : ''}${l.errorMessage || 'Send failed'}`
                        : l.messageId
                        ? 'Delivered'
                        : 'Logged'}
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
