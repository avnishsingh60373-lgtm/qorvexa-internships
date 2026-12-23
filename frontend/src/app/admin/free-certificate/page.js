'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { apiFetch, API_BASE } from '../../../lib/api';

export default function AdminFreeCertificatePage() {
  const [internships, setInternships] = useState([]);
  const [form, setForm] = useState({
    studentName: '',
    studentEmail: '',
    internshipId: '',
    startDate: '',
    completionDate: '',
    reasonNote: '',
  });
  const [createdCert, setCreatedCert] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    apiFetch('/admin/internships')
      .then((d) => {
        const list = d.internships || [];
        setInternships(list);
        if (list.length > 0) {
          setForm((prev) => ({ ...prev, internshipId: list[0]._id }));
        }
      })
      .catch((e) => setErr(e.message));
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setErr('');
    setMsg('');
    setCreatedCert(null);
    try {
      const res = await apiFetch('/admin/free-certificates', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setMsg(res.message);
      setCreatedCert(res.certificate);
      setForm((prev) => ({
        ...prev,
        studentName: '',
        studentEmail: '',
        startDate: '',
        completionDate: '',
        reasonNote: '',
      }));
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AdminShell>
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Generate Free Certificate (Admin Only)</h1>
          <p className="text-sm text-slate-600">
            Issues a Complimentary certificate with a unique serial number, barcode, QR code, and
            admin signature. Public Verify shows only &ldquo;Certificate of Completion&rdquo; by default.
          </p>
        </div>

        {err && <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded">{err}</p>}
        {msg && <p className="text-sm text-green-700 bg-green-50 border border-green-200 p-3 rounded">{msg}</p>}

        {createdCert && (
          <div className="bg-green-50 border border-green-200 rounded p-4 flex items-center justify-between">
            <div>
              <p className="font-bold text-sm text-green-900">
                Generated: {createdCert.certificateNumber}
              </p>
              <p className="text-xs text-green-700">
                {createdCert.studentName} • {createdCert.internshipTitle}
              </p>
            </div>
            <a
              href={`${API_BASE}/admin/certificates/${createdCert._id}/download`}
              className="bg-green-700 text-white px-4 py-2 rounded text-xs font-medium hover:bg-green-800"
            >
              Download PDF
            </a>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded p-6 space-y-4 text-sm">
          <div>
            <label className="block font-medium mb-1">Student Full Name</label>
            <input
              type="text"
              required
              value={form.studentName}
              onChange={(e) => setForm({ ...form, studentName: e.target.value })}
              className="w-full border border-slate-300 rounded px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-medium mb-1">Student Email</label>
            <input
              type="email"
              required
              value={form.studentEmail}
              onChange={(e) => setForm({ ...form, studentEmail: e.target.value })}
              className="w-full border border-slate-300 rounded px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-medium mb-1">Internship</label>
            <select
              required
              value={form.internshipId}
              onChange={(e) => setForm({ ...form, internshipId: e.target.value })}
              className="w-full border border-slate-300 rounded px-3 py-2"
            >
              {internships.map((i) => (
                <option key={i._id} value={i._id}>
                  [{i.category}] {i.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-medium mb-1">Start Date</label>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full border border-slate-300 rounded px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Completion Date</label>
              <input
                type="date"
                required
                value={form.completionDate}
                onChange={(e) => setForm({ ...form, completionDate: e.target.value })}
                className="w-full border border-slate-300 rounded px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium mb-1">Reason / Note</label>
            <input
              type="text"
              required
              placeholder="e.g. Scholarship / Campus Ambassador / Partner Grant"
              value={form.reasonNote}
              onChange={(e) => setForm({ ...form, reasonNote: e.target.value })}
              className="w-full border border-slate-300 rounded px-3 py-2"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="bg-cyan-600 text-white px-5 py-2.5 rounded-lg font-medium hover:bg-cyan-700 disabled:opacity-50 cursor-pointer shadow-xs"
          >
            {submitting ? 'Generating...' : 'Generate Free Certificate'}
          </button>
        </form>
      </div>
    </AdminShell>
  );
}
