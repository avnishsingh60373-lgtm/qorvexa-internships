'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { apiFetch } from '../../../lib/api';

const EMPTY_FORM = {
  studentName: '',
  roleOrCollege: '',
  trackTitle: '',
  quote: '',
  caseStudySummary: '',
  projectUrl: '',
  certificateCode: '',
  rating: 5,
  displayOrder: 0,
  isPublished: true,
};

export default function AdminTestimonialsPage() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function loadTestimonials() {
    try {
      const d = await apiFetch('/admin/testimonials');
      setItems(d.testimonials || []);
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    loadTestimonials();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setErr('');
    try {
      if (editingId) {
        await apiFetch(`/admin/testimonials/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        setMsg('Testimonial updated.');
      } else {
        await apiFetch('/admin/testimonials', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        setMsg('Real student testimonial published.');
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      await loadTestimonials();
    } catch (e) {
      setErr(e.message);
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(item) {
    setEditingId(item._id);
    setForm({
      studentName: item.studentName || '',
      roleOrCollege: item.roleOrCollege || '',
      trackTitle: item.trackTitle || '',
      quote: item.quote || '',
      caseStudySummary: item.caseStudySummary || '',
      projectUrl: item.projectUrl || '',
      certificateCode: item.certificateCode || '',
      rating: item.rating || 5,
      displayOrder: item.displayOrder || 0,
      isPublished: item.isPublished !== false,
    });
    setMsg('');
    setErr('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleDelete(id, name) {
    if (!window.confirm(`Delete testimonial from "${name}"?`)) return;
    setMsg('');
    setErr('');
    try {
      await apiFetch(`/admin/testimonials/${id}`, { method: 'DELETE' });
      setMsg('Testimonial deleted.');
      if (editingId === id) {
        setEditingId(null);
        setForm(EMPTY_FORM);
      }
      await loadTestimonials();
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0a1526]">
            Student Testimonials &amp; Case Studies ({items.length})
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Add <strong>only real feedback</strong> from verified Qorvexa students. The homepage
            section stays completely hidden until you publish at least one genuine entry.
          </p>
        </div>

        {msg && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 text-sm font-semibold">
            {msg}
          </div>
        )}
        {err && (
          <div className="rounded-xl bg-red-50 border border-red-200 text-red-800 px-4 py-2.5 text-sm font-semibold">
            {err}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold text-[#0a1526] text-base">
              {editingId ? 'Edit Testimonial' : 'Add Real Student Testimonial'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(EMPTY_FORM);
                }}
                className="text-xs font-semibold text-slate-600 hover:text-[#0a1526] underline cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Student Name *
              </label>
              <input
                type="text"
                required
                value={form.studentName}
                onChange={(e) => setForm({ ...form, studentName: e.target.value })}
                placeholder="e.g. Priya Sharma"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                College / Role
              </label>
              <input
                type="text"
                value={form.roleOrCollege}
                onChange={(e) => setForm({ ...form, roleOrCollege: e.target.value })}
                placeholder="e.g. B.Tech CSE, AKTU"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Internship Track *
              </label>
              <input
                type="text"
                required
                value={form.trackTitle}
                onChange={(e) => setForm({ ...form, trackTitle: e.target.value })}
                placeholder="e.g. Full-Stack Web Dev"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Student Quote * (max 450 chars)
            </label>
            <textarea
              required
              rows={3}
              maxLength={450}
              value={form.quote}
              onChange={(e) => setForm({ ...form, quote: e.target.value })}
              placeholder="Paste the student's genuine feedback here..."
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Case Study / Outcome Summary (optional, max 360 chars)
            </label>
            <textarea
              rows={2}
              maxLength={360}
              value={form.caseStudySummary}
              onChange={(e) => setForm({ ...form, caseStudySummary: e.target.value })}
              placeholder="e.g. Built a deployed MERN task manager across 3 GitHub phases and used it in campus placements."
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5 text-sm">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                GitHub / Live Project URL (optional)
              </label>
              <input
                type="url"
                value={form.projectUrl}
                onChange={(e) => setForm({ ...form, projectUrl: e.target.value })}
                placeholder="https://github.com/student/project"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Certificate ID (optional)
              </label>
              <input
                type="text"
                value={form.certificateCode}
                onChange={(e) => setForm({ ...form, certificateCode: e.target.value })}
                placeholder="e.g. QRX-2027-0001"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Rating</label>
                <select
                  value={form.rating}
                  onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}
                  className="w-full border border-slate-300 rounded-xl px-2.5 py-2"
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>
                      {r} ★
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Order</label>
                <input
                  type="number"
                  min={0}
                  max={999}
                  value={form.displayOrder}
                  onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) || 0 })}
                  className="w-full border border-slate-300 rounded-xl px-2.5 py-2"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                className="accent-[#f05a40] w-4 h-4"
              />
              Published (visible on homepage)
            </label>
            <button
              type="submit"
              disabled={saving}
              className="qrx-btn-coral-luxe px-5 py-2 rounded-xl text-xs font-bold disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Testimonial'}
            </button>
          </div>
        </form>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          {items.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-600">
              No testimonials added yet. The homepage section remains hidden until you add real student feedback.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {items.map((item) => (
                <div key={item._id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-[#0a1526]">{item.studentName}</span>
                      {item.roleOrCollege && (
                        <span className="text-xs text-slate-600">• {item.roleOrCollege}</span>
                      )}
                      <span className="text-[11px] font-bold bg-orange-50 text-[#c93f26] border border-orange-200 px-2 py-0.5 rounded-full">
                        {item.trackTitle}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          item.isPublished
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-300'
                        }`}
                      >
                        {item.isPublished ? 'Published' : 'Draft'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 italic">&ldquo;{item.quote}&rdquo;</p>
                    {item.caseStudySummary && (
                      <p className="text-xs text-slate-600">
                        <strong className="text-slate-800">Outcome:</strong> {item.caseStudySummary}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-3 text-[11px] text-slate-600">
                      <span>{'★'.repeat(item.rating || 5)}</span>
                      <span>Order: {item.displayOrder || 0}</span>
                      {item.certificateCode && <span>Cert: {item.certificateCode}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEdit(item)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item._id, item.studentName)}
                      className="px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
