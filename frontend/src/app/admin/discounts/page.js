'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { apiFetch } from '../../../lib/api';

const PRESETS = [
  { name: 'Diwali Mega Sale', type: 'percent', value: 30 },
  { name: 'Holi Special Offer', type: 'percent', value: 25 },
  { name: 'Independence Day Offer', type: 'percent', value: 20 },
  { name: 'New Year Special', type: 'flat', value: 20 },
  { name: 'Exam Season Discount', type: 'flat', value: 15 },
];

function toDateInput(val) {
  if (!val) return '';
  return String(val).slice(0, 10);
}

export default function AdminDiscountsPage() {
  const [form, setForm] = useState({
    festivalDiscountEnabled: false,
    festivalName: '',
    festivalDiscountType: 'percent',
    festivalDiscountValue: 0,
    festivalStartsAt: '',
    festivalEndsAt: '',
  });
  const [baseFeeInr, setBaseFeeInr] = useState(59);
  const [totalInternships, setTotalInternships] = useState(230);
  const [savedPreview, setSavedPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function loadDiscount() {
    setLoading(true);
    setErr('');
    try {
      const d = await apiFetch('/admin/discount');
      const cfg = d.discount || {};
      setForm({
        festivalDiscountEnabled: Boolean(cfg.festivalDiscountEnabled),
        festivalName: cfg.festivalName || '',
        festivalDiscountType: cfg.festivalDiscountType === 'flat' ? 'flat' : 'percent',
        festivalDiscountValue: Number(cfg.festivalDiscountValue) || 0,
        festivalStartsAt: toDateInput(cfg.festivalStartsAt),
        festivalEndsAt: toDateInput(cfg.festivalEndsAt),
      });
      setBaseFeeInr(d.baseFeeInr ?? 59);
      setTotalInternships(d.totalInternships ?? 230);
      setSavedPreview(d.preview || null);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDiscount();
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setErr('');
    try {
      const res = await apiFetch('/admin/discount', {
        method: 'PUT',
        body: JSON.stringify({
          ...form,
          festivalDiscountValue: Number(form.festivalDiscountValue) || 0,
          festivalStartsAt: form.festivalStartsAt || null,
          festivalEndsAt: form.festivalEndsAt || null,
        }),
      });
      setSavedPreview(res.preview || null);
      setMsg(res.message);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setSaving(false);
    }
  }

  const rawVal = Math.max(0, Number(form.festivalDiscountValue) || 0);
  const previewVal = form.festivalDiscountType === 'percent' ? Math.min(99, rawVal) : rawVal;
  const previewSavings = form.festivalDiscountEnabled
    ? form.festivalDiscountType === 'percent'
      ? Math.round((baseFeeInr * previewVal) / 100)
      : Math.min(baseFeeInr, Math.round(previewVal))
    : 0;
  const previewFinal = Math.max(0, baseFeeInr - previewSavings);

  const badgeStatus = savedPreview?.status || 'inactive';

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="relative overflow-hidden rounded-2xl p-6 sm:p-7 shadow-xl border border-white/15 bg-gradient-to-br from-[#0a1526] via-[#3b0764] to-[#9d174d] text-white flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-block text-[10px] font-bold uppercase tracking-[0.14em] px-2.5 py-1 rounded-full bg-white/15 text-amber-200">
              Global Pricing • Server-Enforced
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Festival Discount Portal
            </h1>
            <p className="text-xs sm:text-sm text-rose-100 max-w-xl">
              Apply a festival offer once and it automatically updates the fee on all{' '}
              <strong>{totalInternships}</strong> internships (Razorpay, UPI QR, and live banners).
            </p>
          </div>
          <span
            className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider ${
              badgeStatus === 'active'
                ? 'bg-emerald-300 text-[#020617]'
                : badgeStatus === 'scheduled'
                ? 'bg-amber-300 text-[#020617]'
                : 'bg-white/20 text-white'
            }`}
          >
            {badgeStatus === 'active'
              ? 'Live Now'
              : badgeStatus === 'scheduled'
              ? 'Scheduled'
              : badgeStatus === 'expired'
              ? 'Expired'
              : 'Inactive'}
          </span>
        </div>

        {err && <p className="text-sm text-red-700 bg-red-50 border border-red-200 p-3.5 rounded-xl font-medium">{err}</p>}
        {msg && <p className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 p-3.5 rounded-xl font-medium">{msg}</p>}

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
            Loading festival discount settings...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={handleSave}
              className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-sm text-sm"
            >
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Quick Festival Presets
                </p>
                <div className="flex flex-wrap gap-2">
                  {PRESETS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          festivalName: p.name,
                          festivalDiscountType: p.type,
                          festivalDiscountValue: p.value,
                        }))
                      }
                      className="text-xs font-bold px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 hover:bg-amber-100 cursor-pointer transition"
                    >
                      {p.name} ({p.type === 'percent' ? `${p.value}%` : `Rs ${p.value}`})
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <div>
                  <p className="font-bold text-[#0a1526]">Enable Festival Discount on All Internships</p>
                  <p className="text-xs text-slate-500">
                    When turned ON, students see the discounted price and pay the exact reduced fee automatically.
                  </p>
                </div>
                <input
                  type="checkbox"
                  className="w-5 h-5 accent-rose-600 cursor-pointer"
                  checked={form.festivalDiscountEnabled}
                  onChange={(e) => setForm({ ...form, festivalDiscountEnabled: e.target.checked })}
                />
              </label>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Festival / Offer Name
                </label>
                <input
                  type="text"
                  maxLength={80}
                  placeholder="e.g. Diwali Mega Sale"
                  value={form.festivalName}
                  onChange={(e) => setForm({ ...form, festivalName: e.target.value })}
                  className="w-full border-2 border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Discount Type
                  </label>
                  <select
                    value={form.festivalDiscountType}
                    onChange={(e) => setForm({ ...form, festivalDiscountType: e.target.value })}
                    className="w-full border-2 border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-rose-500"
                  >
                    <option value="percent">Percentage (% Off)</option>
                    <option value="flat">Flat Amount (Rs Off)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Discount Value ({form.festivalDiscountType === 'percent' ? '%' : 'INR'})
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={form.festivalDiscountType === 'percent' ? 99 : 100000}
                    value={form.festivalDiscountValue}
                    onChange={(e) => setForm({ ...form, festivalDiscountValue: e.target.value })}
                    className="w-full border-2 border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Start Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={form.festivalStartsAt}
                    onChange={(e) => setForm({ ...form, festivalStartsAt: e.target.value })}
                    className="w-full border-2 border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    End Date (Optional — Auto-Expires)
                  </label>
                  <input
                    type="date"
                    value={form.festivalEndsAt}
                    onChange={(e) => setForm({ ...form, festivalEndsAt: e.target.value })}
                    className="w-full border-2 border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-gradient-to-r from-[#ff6b4a] via-[#f05a40] to-[#e11d48] text-white px-6 py-2.5 rounded-xl font-bold shadow-md hover:brightness-110 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Saving Offer...' : 'Save Festival Discount'}
                </button>
                {form.festivalDiscountEnabled && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      setForm((prev) => ({ ...prev, festivalDiscountEnabled: false }));
                      setSaving(true);
                      setMsg('');
                      setErr('');
                      try {
                        const res = await apiFetch('/admin/discount', {
                          method: 'PUT',
                          body: JSON.stringify({
                            ...form,
                            festivalDiscountEnabled: false,
                            festivalDiscountValue: Number(form.festivalDiscountValue) || 0,
                            festivalStartsAt: form.festivalStartsAt || null,
                            festivalEndsAt: form.festivalEndsAt || null,
                          }),
                        });
                        setSavedPreview(res.preview || null);
                        setMsg('Festival discount turned OFF. Regular pricing restored.');
                      } catch (e2) {
                        setErr(e2.message);
                      } finally {
                        setSaving(false);
                      }
                    }}
                    className="border border-slate-300 bg-white text-slate-700 px-4 py-2.5 rounded-xl font-bold text-xs hover:bg-slate-50 cursor-pointer"
                  >
                    Turn Off Offer
                  </button>
                )}
              </div>
            </form>

            {/* Live Price Preview Card */}
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white border-2 border-amber-200 rounded-2xl p-6 shadow-sm space-y-4">
                <p className="text-xs font-extrabold uppercase tracking-wider text-amber-800">
                  Live Price Preview
                </p>
                <div className="rounded-xl bg-gradient-to-br from-amber-50 to-rose-50 border border-amber-200 p-4 text-center space-y-1.5">
                  <p className="text-xs font-bold text-rose-700">
                    {form.festivalName || 'Festival Offer'}
                  </p>
                  <div className="flex items-baseline justify-center gap-2">
                    {form.festivalDiscountEnabled && previewSavings > 0 && (
                      <span className="text-base line-through text-slate-400 font-semibold">
                        Rs {baseFeeInr}
                      </span>
                    )}
                    <span className="text-4xl font-extrabold text-[#0a1526]">Rs {previewFinal}</span>
                  </div>
                  {form.festivalDiscountEnabled && previewSavings > 0 ? (
                    <span className="inline-block text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      Save Rs {previewSavings} (
                      {form.festivalDiscountType === 'percent' ? `${previewVal}% OFF` : 'FLAT OFF'})
                    </span>
                  ) : (
                    <span className="inline-block text-[11px] font-semibold text-slate-500">
                      Regular certificate fee
                    </span>
                  )}
                </div>

                <div className="text-xs text-slate-600 space-y-1.5 leading-relaxed">
                  <p>• Applies automatically to all <strong>{totalInternships}</strong> active internships.</p>
                  <p>• Calculated 100% server-side — students cannot alter prices.</p>
                  <p>• Banner appears automatically across the Student Portal while live.</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
