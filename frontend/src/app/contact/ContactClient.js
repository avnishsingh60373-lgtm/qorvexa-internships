'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '../../lib/api';
import { ThankYouPopup } from '../../components/MotionPrimitives';

export default function ContactClient() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '', website: '' });
  const [loggedInUser, setLoggedInUser] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showThankYou, setShowThankYou] = useState(false);

  useEffect(() => {
    let active = true;
    const syncUser = () => {
      apiFetch('/auth/me')
        .then((res) => {
          if (!active) return;
          if (res?.user) {
            setLoggedInUser(res.user);
            setForm((prev) => ({
              ...prev,
              name: prev.name || res.user.name || '',
              email: res.user.email || prev.email || '',
            }));
          } else {
            setLoggedInUser(null);
          }
        })
        .catch(() => {
          if (active) setLoggedInUser(null);
        });
    };
    syncUser();
    window.addEventListener('qorvexa-auth-changed', syncUser);
    return () => {
      active = false;
      window.removeEventListener('qorvexa-auth-changed', syncUser);
    };
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const data = await apiFetch('/public/contact', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setSuccess(data.message);
      setShowThankYou(true);
      setForm({
        name: loggedInUser?.name || '',
        email: loggedInUser?.email || '',
        subject: '',
        message: '',
        website: '',
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <ThankYouPopup
        open={showThankYou}
        title="Thank You for Reaching Out!"
        message="We received your message and usually respond within 24 hours."
        durationMs={5000}
        onClose={() => setShowThankYou(false)}
      />
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl p-7 shadow-sm space-y-4 qrx-ent-fade-right"
      >
        {/* Hidden honeypot spam trap */}
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={form.website}
          onChange={(e) => setForm({ ...form, website: e.target.value })}
          className="hidden"
        />
      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-lg font-bold text-[#0e2a33]">Send Us a Message</h2>
        <p className="text-xs text-slate-500 mt-0.5">We usually respond within 24 hours.</p>
      </div>
      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded-lg">
          {error}
        </p>
      )}
      {success && (
        <p className="text-sm text-green-700 bg-green-50 border border-green-200 p-3 rounded-lg">
          {success}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
            Full Name
          </label>
          <input
            type="text"
            required
            placeholder="Your name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-[#020617]"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Email Address
            </label>
            {loggedInUser && (
              <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                Signed in
              </span>
            )}
          </div>
          <input
            type="email"
            required
            readOnly={Boolean(loggedInUser?.email)}
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className={`w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-[#020617] ${
              loggedInUser?.email ? 'bg-slate-50 cursor-not-allowed font-medium' : ''
            }`}
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
          Subject
        </label>
        <input
          type="text"
          required
          placeholder="How can we help?"
          value={form.subject}
          onChange={(e) => setForm({ ...form, subject: e.target.value })}
          className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-[#020617]"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
          Message
        </label>
        <textarea
          rows={4}
          required
          placeholder="Write your message here..."
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-[#020617]"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full sm:w-auto qrx-btn-coral px-6 py-2.5 rounded-full text-sm font-semibold disabled:opacity-50 cursor-pointer"
      >
        {submitting ? 'Sending...' : 'Send Message'}
      </button>
      </form>
    </>
  );
}
