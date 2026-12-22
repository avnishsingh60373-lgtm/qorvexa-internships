'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { apiFetch, API_BASE } from '../../../lib/api';

export default function AdminCertificatesPage() {
  const [certs, setCerts] = useState([]);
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
      const d = await apiFetch(`/admin/certificates?${params.toString()}`);
      setCerts(d.certificates || []);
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

  return (
    <AdminShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Certificates</h1>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadCerts(search, type);
          }}
          className="bg-white border border-slate-200 rounded p-4 flex flex-wrap gap-3"
        >
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by cert number, name, email..."
            className="flex-1 min-w-[200px] border border-slate-300 rounded px-3 py-1.5 text-sm"
          />
          <select
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              loadCerts(search, e.target.value);
            }}
            className="border border-slate-300 rounded px-3 py-1.5 text-sm"
          >
            <option value="All">All Types</option>
            <option value="Paid">Paid</option>
            <option value="Complimentary">Complimentary</option>
          </select>
          <button type="submit" className="bg-blue-700 text-white px-4 py-1.5 rounded text-sm cursor-pointer">
            Search
          </button>
        </form>

        {err && <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded">{err}</p>}
        {msg && <p className="text-sm text-green-700 bg-green-50 border border-green-200 p-3 rounded">{msg}</p>}

        <div className="bg-white border border-slate-200 rounded overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="p-3">Number</th>
                <th className="p-3">Student</th>
                <th className="p-3">Internship</th>
                <th className="p-3">Type</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {certs.map((c) => (
                <tr key={c._id} className="border-b border-slate-100">
                  <td className="p-3 font-mono font-medium">{c.certificateNumber}</td>
                  <td className="p-3">
                    <p className="font-medium">{c.studentName}</p>
                    <p className="text-xs text-slate-500">{c.studentEmail}</p>
                  </td>
                  <td className="p-3">{c.internshipTitle}</td>
                  <td className="p-3">
                    <span
                      className={`text-xs px-2 py-0.5 rounded font-medium ${
                        c.type === 'Complimentary'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {c.type}
                    </span>
                  </td>
                  <td className="p-3">
                    <span
                      className={`text-xs px-2 py-0.5 rounded font-medium ${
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
                        className="text-blue-700 hover:underline font-medium"
                      >
                        Download PDF
                      </a>
                      <button
                        type="button"
                        onClick={() => handleReissue(c._id)}
                        className="text-slate-700 hover:underline cursor-pointer"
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
