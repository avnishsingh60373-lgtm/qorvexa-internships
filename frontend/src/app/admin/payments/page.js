'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { apiFetch, API_BASE } from '../../../lib/api';

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [status, setStatus] = useState('All');
  const [utr, setUtr] = useState('');
  const [rejectReasons, setRejectReasons] = useState({});
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function loadPayments(st = status, u = utr) {
    try {
      const params = new URLSearchParams();
      if (st && st !== 'All') params.set('status', st);
      if (u.trim()) params.set('utr', u.trim());
      const d = await apiFetch(`/admin/payments?${params.toString()}`);
      setPayments(d.payments || []);
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    loadPayments('All', '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleApprove(id) {
    setMsg('');
    setErr('');
    try {
      const res = await apiFetch(`/admin/payments/${id}/approve`, { method: 'POST' });
      setMsg(`${res.message} (${res.certificate?.certificateNumber})`);
      await loadPayments();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function handleReject(id) {
    setMsg('');
    setErr('');
    const reason = rejectReasons[id] || '';
    try {
      const res = await apiFetch(`/admin/payments/${id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
      setMsg(res.message);
      await loadPayments();
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Payments (Manual UPI)</h1>
          <a
            href={`${API_BASE}/admin/payments/export-csv`}
            className="bg-slate-900 text-white px-4 py-2 rounded text-xs font-medium hover:bg-slate-800"
          >
            Export CSV
          </a>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadPayments(status, utr);
          }}
          className="bg-white border border-slate-200 rounded p-4 flex flex-wrap gap-3"
        >
          <input
            type="text"
            value={utr}
            onChange={(e) => setUtr(e.target.value)}
            placeholder="Search by UTR..."
            className="flex-1 min-w-[180px] border border-slate-300 rounded px-3 py-1.5 text-sm"
          />
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              loadPayments(e.target.value, utr);
            }}
            className="border border-slate-300 rounded px-3 py-1.5 text-sm"
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Verified">Verified</option>
            <option value="Certificate Issued">Certificate Issued</option>
            <option value="Rejected">Rejected</option>
          </select>
          <button type="submit" className="bg-cyan-600 text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-cyan-700 cursor-pointer">
            Search
          </button>
        </form>

        {err && <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded">{err}</p>}
        {msg && <p className="text-sm text-green-700 bg-green-50 border border-green-200 p-3 rounded">{msg}</p>}

        <div className="bg-white border border-slate-200 rounded overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
              <tr>
                <th className="p-3">S.No.</th>
                <th className="p-3">UTR / Order</th>
                <th className="p-3">Student</th>
                <th className="p-3">Internship</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p, idx) => (
                <tr key={p._id} className="border-b border-slate-100 hover:bg-slate-50/70">
                  <td className="p-3 text-slate-500 font-medium">{idx + 1}</td>
                  <td className="p-3 font-mono font-medium">{p.utr || p.razorpayOrderId}</td>
                  <td className="p-3">
                    <p className="font-medium">{p.studentId?.name}</p>
                    <p className="text-xs text-slate-500">{p.studentId?.email}</p>
                  </td>
                  <td className="p-3">{p.internshipId?.title}</td>
                  <td className="p-3 font-semibold">
                    {p.isFree || p.amount === 0 ? (
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 font-semibold">
                        Free
                      </span>
                    ) : (
                      <span className="text-emerald-700">Rs {p.amount}</span>
                    )}
                  </td>
                  <td className="p-3">
                    <span className="text-xs px-2 py-0.5 rounded bg-slate-100">{p.status}</span>
                  </td>
                  <td className="p-3">
                    {p.status === 'Pending' ? (
                      <div className="flex flex-col gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleApprove(p._id)}
                          className="bg-green-700 text-white px-2.5 py-1 rounded text-xs cursor-pointer"
                        >
                          Approve &amp; Issue Cert
                        </button>
                        <div className="flex flex-wrap gap-1">
                          {['UTR not found in bank statement', 'Incorrect amount paid', 'Invalid / duplicate UTR'].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setRejectReasons({ ...rejectReasons, [p._id]: preset })}
                              className="bg-slate-100 hover:bg-cyan-50 text-slate-700 border border-slate-200 px-1.5 py-0.5 rounded text-[10px] cursor-pointer"
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                        <div className="flex gap-1">
                          <input
                            type="text"
                            placeholder="Reject reason"
                            value={rejectReasons[p._id] || ''}
                            onChange={(e) => setRejectReasons({ ...rejectReasons, [p._id]: e.target.value })}
                            className="border border-slate-300 rounded px-2 py-1 text-xs w-28"
                          />
                          <button
                            type="button"
                            onClick={() => handleReject(p._id)}
                            className="bg-red-600 text-white px-2 py-1 rounded text-xs cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">{p.rejectionReason || 'Processed'}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
