'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { apiFetch } from '../../../lib/api';

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [err, setErr] = useState('');

  useEffect(() => {
    apiFetch('/admin/audit-logs')
      .then((d) => setLogs(d.logs || []))
      .catch((e) => setErr(e.message));
  }, []);

  return (
    <AdminShell>
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Admin Audit Logs</h1>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 uppercase text-slate-600">
              <tr>
                <th className="p-3">S.No.</th>
                <th className="p-3">Time</th>
                <th className="p-3">Actor</th>
                <th className="p-3">Action</th>
                <th className="p-3">Target</th>
                <th className="p-3">Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l, idx) => (
                <tr key={l._id} className="border-b border-slate-100 hover:bg-slate-50/70">
                  <td className="p-3 text-slate-500 font-medium">{idx + 1}</td>
                  <td className="p-3 whitespace-nowrap">{new Date(l.createdAt).toLocaleString()}</td>
                  <td className="p-3">{l.actorId}</td>
                  <td className="p-3 font-mono font-medium">{l.action}</td>
                  <td className="p-3">{l.targetType}</td>
                  <td className="p-3 font-mono text-slate-600">{JSON.stringify(l.details)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
