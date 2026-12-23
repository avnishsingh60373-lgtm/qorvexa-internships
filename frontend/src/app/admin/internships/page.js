'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { apiFetch, API_BASE } from '../../../lib/api';

const EMPTY_FORM = {
  title: '',
  slug: '',
  category: 'Web Dev',
  description: '',
  duration: '4 Weeks',
  level: 'Beginner',
  feeInr: '',
  isActive: true,
  phases: [
    { phaseNumber: 1, title: '', question: '', taskDescription: '', deliverables: 'Public GitHub Repository', youtubeUrlHindi: '', youtubeUrlEnglish: '' },
    { phaseNumber: 2, title: '', question: '', taskDescription: '', deliverables: 'Public GitHub Repository', youtubeUrlHindi: '', youtubeUrlEnglish: '' },
    { phaseNumber: 3, title: '', question: '', taskDescription: '', deliverables: 'Public GitHub Repository', youtubeUrlHindi: '', youtubeUrlEnglish: '' },
  ],
};

export default function AdminInternshipsPage() {
  const [internships, setInternships] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState('');
  const [csvFile, setCsvFile] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function loadData() {
    try {
      const d = await apiFetch('/admin/internships');
      setInternships(d.internships || []);
      setCategories(d.categories || []);
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function updatePhase(idx, key, val) {
    const next = form.phases.map((p, i) => (i === idx ? { ...p, [key]: val } : p));
    setForm({ ...form, phases: next });
  }

  async function handleSave(e) {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      const payload = {
        ...form,
        feeInr: form.feeInr === '' || form.feeInr === null ? null : Number(form.feeInr),
      };
      if (editingId) {
        const res = await apiFetch(`/admin/internships/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setMsg(res.message);
      } else {
        const res = await apiFetch('/admin/internships', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setMsg(res.message);
      }
      setForm(EMPTY_FORM);
      setEditingId('');
      await loadData();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function handleToggle(id) {
    setMsg('');
    setErr('');
    try {
      const res = await apiFetch(`/admin/internships/${id}/toggle`, { method: 'PATCH' });
      setMsg(res.message);
      await loadData();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this internship?')) return;
    setMsg('');
    setErr('');
    try {
      const res = await apiFetch(`/admin/internships/${id}`, { method: 'DELETE' });
      setMsg(res.message);
      await loadData();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function handleCsvImport(e) {
    e.preventDefault();
    if (!csvFile) return;
    setMsg('');
    setErr('');
    try {
      const fd = new FormData();
      fd.append('file', csvFile);
      const res = await apiFetch('/admin/internships/import-csv', {
        method: 'POST',
        body: fd,
      });
      setMsg(res.message + (res.errors?.length ? ` (${res.errors.length} row errors)` : ''));
      setCsvFile(null);
      await loadData();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Manage Internships ({internships.length})</h1>
        {err && <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded">{err}</p>}
        {msg && <p className="text-sm text-green-700 bg-green-50 border border-green-200 p-3 rounded">{msg}</p>}

        {/* Create / Edit Form */}
        <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded p-5 space-y-4">
          <h2 className="font-bold text-lg">{editingId ? 'Edit Internship' : 'Add New Internship'}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            <input
              type="text"
              required
              placeholder="Internship Title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="border border-slate-300 rounded px-3 py-2"
            />
            <input
              type="text"
              placeholder="URL Slug (auto-generated if blank; changing triggers 301 redirect)"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              className="border border-slate-300 rounded px-3 py-2 font-mono"
            />
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="border border-slate-300 rounded px-3 py-2"
            >
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Duration (e.g. 4 Weeks)"
              value={form.duration}
              onChange={(e) => setForm({ ...form, duration: e.target.value })}
              className="border border-slate-300 rounded px-3 py-2"
            />
            <select
              value={form.level}
              onChange={(e) => setForm({ ...form, level: e.target.value })}
              className="border border-slate-300 rounded px-3 py-2"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
            <input
              type="number"
              min={0}
              placeholder="Custom Price INR (blank = global default)"
              value={form.feeInr}
              onChange={(e) => setForm({ ...form, feeInr: e.target.value })}
              className="border border-slate-300 rounded px-3 py-2"
            />
          </div>
          <textarea
            rows={2}
            required
            placeholder="Internship description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full border border-slate-300 rounded px-3 py-2 text-sm"
          />

          <div className="space-y-3">
            {form.phases.map((p, idx) => (
              <div key={p.phaseNumber} className="border border-slate-200 rounded p-3 space-y-2 text-sm">
                <p className="font-semibold text-xs text-cyan-700">Phase {p.phaseNumber}</p>
                <input
                  type="text"
                  required
                  placeholder={`Phase ${p.phaseNumber} Title`}
                  value={p.title}
                  onChange={(e) => updatePhase(idx, 'title', e.target.value)}
                  className="w-full border border-slate-300 rounded px-3 py-1.5"
                />
                <input
                  type="text"
                  placeholder={`Phase ${p.phaseNumber} Project Question (students answer with GitHub repo)`}
                  value={p.question || ''}
                  onChange={(e) => updatePhase(idx, 'question', e.target.value)}
                  className="w-full border border-cyan-200 rounded px-3 py-1.5"
                />
                <textarea
                  rows={2}
                  required
                  placeholder={`Phase ${p.phaseNumber} Task Description`}
                  value={p.taskDescription}
                  onChange={(e) => updatePhase(idx, 'taskDescription', e.target.value)}
                  className="w-full border border-slate-300 rounded px-3 py-1.5"
                />
                <input
                  type="text"
                  required
                  placeholder="Deliverables"
                  value={p.deliverables}
                  onChange={(e) => updatePhase(idx, 'deliverables', e.target.value)}
                  className="w-full border border-slate-300 rounded px-3 py-1.5"
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <input
                    type="url"
                    placeholder="Tutorial YouTube URL (Hindi) - optional"
                    value={p.youtubeUrlHindi || ''}
                    onChange={(e) => updatePhase(idx, 'youtubeUrlHindi', e.target.value)}
                    className="w-full border border-slate-300 rounded px-3 py-1.5"
                  />
                  <input
                    type="url"
                    placeholder="Tutorial YouTube URL (English) - optional"
                    value={p.youtubeUrlEnglish || ''}
                    onChange={(e) => updatePhase(idx, 'youtubeUrlEnglish', e.target.value)}
                    className="w-full border border-slate-300 rounded px-3 py-1.5"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <button type="submit" className="bg-cyan-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-cyan-700 cursor-pointer shadow-xs">
              {editingId ? 'Update Internship' : 'Create Internship'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId('');
                  setForm(EMPTY_FORM);
                }}
                className="border border-slate-300 px-4 py-2 rounded text-sm cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* CSV Bulk Editor */}
        <form onSubmit={handleCsvImport} className="bg-white border border-slate-200 rounded p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-base">CSV Bulk Export &amp; Import</h2>
            <a
              href={`${API_BASE}/admin/internships/export-csv`}
              className="bg-cyan-600 text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold hover:bg-cyan-700"
            >
              Export All Internships CSV
            </a>
          </div>
          <p className="text-xs text-slate-500">
            Export to edit phase questions and Hindi/English YouTube links in Excel/Sheets, then re-import by matching <code className="bg-slate-100 px-1 rounded">slug</code> (or omit slug to create new tracks).
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="file"
              accept=".csv"
              onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
              className="text-sm"
            />
            <button
              type="submit"
              disabled={!csvFile}
              className="bg-slate-900 text-white px-4 py-2 rounded text-sm disabled:opacity-50 cursor-pointer"
            >
              Import / Update CSV
            </button>
          </div>
        </form>

        {/* List */}
        <div className="bg-white border border-slate-200 rounded overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
              <tr>
                <th className="p-3">S.No.</th>
                <th className="p-3">Title</th>
                <th className="p-3">Category</th>
                <th className="p-3">Price</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {internships.map((item, idx) => (
                <tr key={item._id} className="border-b border-slate-100 hover:bg-slate-50/70">
                  <td className="p-3 text-slate-500 font-medium">{idx + 1}</td>
                  <td className="p-3 font-medium">{item.title}</td>
                  <td className="p-3">{item.category}</td>
                  <td className="p-3 text-xs">
                    {typeof item.feeInr === 'number' ? `Rs ${item.feeInr}` : 'Global Default'}
                  </td>
                  <td className="p-3">
                    <span className={`text-xs px-2 py-0.5 rounded ${item.isActive ? 'bg-green-100 text-green-800' : 'bg-slate-200 text-slate-600'}`}>
                      {item.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td className="p-3 flex gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(item._id);
                        setForm({
                          title: item.title,
                          slug: item.slug,
                          category: item.category,
                          description: item.description,
                          duration: item.duration,
                          level: item.level,
                          feeInr: typeof item.feeInr === 'number' ? String(item.feeInr) : '',
                          isActive: item.isActive,
                          phases: (item.phases || []).map((ph) => ({
                            ...ph,
                            youtubeUrlHindi: ph.youtubeUrlHindi || '',
                            youtubeUrlEnglish: ph.youtubeUrlEnglish || '',
                          })),
                        });
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="bg-cyan-50 border border-cyan-200 text-cyan-800 px-2.5 py-1 rounded-md hover:bg-cyan-100 cursor-pointer font-medium"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggle(item._id)}
                      className="bg-amber-50 border border-amber-200 text-amber-800 px-2.5 py-1 rounded-md hover:bg-amber-100 cursor-pointer font-medium"
                    >
                      {item.isActive ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item._id)}
                      className="bg-red-50 border border-red-200 text-red-700 px-2.5 py-1 rounded-md hover:bg-red-100 cursor-pointer font-medium"
                    >
                      Delete
                    </button>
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
