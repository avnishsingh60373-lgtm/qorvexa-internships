'use client';

import { useState } from 'react';
import { apiFetch } from '../../lib/api';

export default function ContactClient() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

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
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-gradient-to-br from-white to-cyan-50/40 border border-cyan-200 rounded-2xl p-7 shadow-sm space-y-4"
    >
      <div className="border-b border-cyan-100 pb-3">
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
            className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
            Email Address
          </label>
          <input
            type="email"
            required
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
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
          className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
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
          className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full sm:w-auto bg-cyan-600 text-white px-6 py-2.5 rounded-lg text-sm font-semibold hover:bg-cyan-700 disabled:opacity-50 cursor-pointer shadow-sm"
      >
        {submitting ? 'Sending...' : 'Send Message'}
      </button>
    </form>
  );
}
