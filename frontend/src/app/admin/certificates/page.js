'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { apiFetch, API_BASE } from '../../../lib/api';

export default function AdminCertificatesPage() {
  const [certs, setCerts] = useState([]);
  const [payments, setPayments] = useState([]);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('All');
  const [revokeReasons, setRevokeReasons] = useState({});
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function loadCerts(q = search, t = type) {
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('search', q.trim());
      if (t !== 'All') params.set('type', t);
      const [certRes, payRes] = await Promise.all([
        apiFetch(`/admin/certificates?${params.toString()}`),
        apiFetch('/admin/payments'),
      ]);
      setCerts(certRes.certificates || []);
      setPayments(payRes.payments || []);
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    loadCerts('', 'All');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleRevoke(id) {
    setMsg('');
    setErr('');
    try {
      const res = await apiFetch(`/admin/certificates/${id}/revoke`, {
        method: 'POST',
        body: JSON.stringify({ reason: revokeReasons[id] || '' }),
      });
      setMsg(res.message);
      await loadCerts();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function handleReissue(id) {
    setMsg('');
    setErr('');
    try {
      const res = await apiFetch(`/admin/certificates/${id}/reissue`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setMsg(res.message);
      await loadCerts();
    } catch (e) {
      setErr(e.message);
    }
  }

  // Analytics calculations for Payment & Certificate Graph
  const paidCerts = certs.filter((c) => c.type === 'Paid').length;
  const freeCerts = certs.filter((c) => c.type === 'Complimentary').length;
  const validCerts = certs.filter((c) => c.status === 'Valid').length;
  const revokedCerts = certs.filter((c) => c.status === 'Revoked').length;

  const issuedPayments = payments.filter((p) => p.status === 'Certificate Issued' || p.status === 'Verified');
  const pendingPayments = payments.filter((p) => p.status === 'Pending');
  const rejectedPayments = payments.filter((p) => p.status === 'Rejected');
  const totalRevenue = issuedPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  const maxBar = Math.max(1, paidCerts, freeCerts, issuedPayments.length, pendingPayments.length, rejectedPayments.length);
  const pct = (val) => `${Math.round((val / maxBar) * 100)}%`;

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Certificates &amp; Payment Graph</h1>
            <p className="text-xs text-slate-500">
              {certs.length} certificate(s) • Total Verified Revenue: Rs {totalRevenue}
            </p>
          </div>
        </div>

        {/* Payment & Certificate Graph */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
            <h2 className="font-bold text-sm text-slate-900">Payment Status Breakdown</h2>
            <div className="space-y-2.5 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="font-medium text-slate-700">Verified / Issued ({issuedPayments.length})</span>
                  <span className="font-semibold text-green-700">Rs {totalRevenue}</span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-green-600 rounded-full" style={{ width: pct(issuedPayments.length) }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="font-medium text-slate-700">Pending Verification ({pendingPayments.length})</span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-amber-500 rounded-full" style={{ width: pct(pendingPayments.length) }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="font-medium text-slate-700">Rejected ({rejectedPayments.length})</span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-red-500 rounded-full" style={{ width: pct(rejectedPayments.length) }} />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
            <h2 className="font-bold text-sm text-slate-900">Certificates by Type &amp; Status</h2>
            <div className="space-y-2.5 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="font-medium text-slate-700">Paid Certificates ({paidCerts})</span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-cyan-600 rounded-full" style={{ width: pct(paidCerts) }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="font-medium text-slate-700">Complimentary / Free ({freeCerts})</span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-purple-600 rounded-full" style={{ width: pct(freeCerts) }} />
                </div>
              </div>
              <div className="pt-1 flex gap-4 text-xs">
                <span className="px-2.5 py-1 rounded-full bg-green-100 text-green-800 font-semibold">
                  Valid: {validCerts}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-red-100 text-red-800 font-semibold">
                  Revoked: {revokedCerts}
                </span>
              </div>
            </div>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadCerts(search, type);
          }}
          className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-wrap gap-3"
        >
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by cert number, name, email..."
            className="flex-1 min-w-[200px] border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
          <select
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              loadCerts(search, e.target.value);
            }}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
          >
            <option value="All">All Types</option>
            <option value="Paid">Paid</option>
            <option value="Complimentary">Complimentary</option>
          </select>
          <button type="submit" className="bg-cyan-600 text-white px-4 py-2 rounded-lg text-sm font-medium cursor-pointer hover:bg-cyan-700">
            Search
          </button>
        </form>

        {err && <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded-lg">{err}</p>}
        {msg && <p className="text-sm text-green-700 bg-green-50 border border-green-200 p-3 rounded-lg">{msg}</p>}

        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
              <tr>
                <th className="p-3">S.No.</th>
                <th className="p-3">Number</th>
                <th className="p-3">Student</th>
                <th className="p-3">Internship</th>
                <th className="p-3">Type</th>
                <th className="p-3">Price</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {certs.map((c, idx) => (
                <tr key={c._id} className="border-b border-slate-100 hover:bg-slate-50/70">
                  <td className="p-3 text-slate-500 font-medium">{idx + 1}</td>
                  <td className="p-3 font-mono font-semibold">{c.certificateNumber}</td>
                  <td className="p-3">
                    <p className="font-medium">{c.studentName}</p>
                    <p className="text-xs text-slate-500">{c.studentEmail}</p>
                  </td>
                  <td className="p-3">{c.internshipTitle}</td>
                  <td className="p-3">
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                        c.type === 'Complimentary'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-cyan-100 text-cyan-800'
                      }`}
                    >
                      {c.type}
                    </span>
                  </td>
                  <td className="p-3 font-semibold">
                    {c.type === 'Complimentary' || c.amount === 0 ? (
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 font-semibold">
                        Free
                      </span>
                    ) : (
                      <span className="text-emerald-700">Rs {c.amount}</span>
                    )}
                  </td>
                  <td className="p-3">
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                        c.status === 'Valid'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {c.status}
                    </span>
                  </td>
                  <td className="p-3 space-y-1.5 text-xs">
                    <div className="flex gap-2">
                      <a
                        href={`${API_BASE}/admin/certificates/${c._id}/download`}
                        className="bg-cyan-600 text-white px-2.5 py-1 rounded-md hover:bg-cyan-700 font-semibold"
                      >
                        Download PDF
                      </a>
                      <button
                        type="button"
                        onClick={() => handleReissue(c._id)}
                        className="bg-slate-100 border border-slate-200 text-slate-700 px-2.5 py-1 rounded-md hover:bg-slate-200 cursor-pointer font-medium"
                      >
                        Reissue
                      </button>
                    </div>
                    {c.status === 'Valid' && (
                      <div className="flex gap-1">
                        <input
                          type="text"
                          placeholder="Revoke reason"
                          value={revokeReasons[c._id] || ''}
                          onChange={(e) => setRevokeReasons({ ...revokeReasons, [c._id]: e.target.value })}
                          className="border border-slate-300 rounded px-2 py-0.5 w-28"
                        />
                        <button
                          type="button"
                          onClick={() => handleRevoke(c._id)}
                          className="bg-red-600 text-white px-2 py-0.5 rounded cursor-pointer"
                        >
                          Revoke
                        </button>
                      </div>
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
