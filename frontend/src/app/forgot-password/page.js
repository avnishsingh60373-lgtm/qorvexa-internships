'use client';

import { useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '../../lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [devResetUrl, setDevResetUrl] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    setDevResetUrl('');
    try {
      const data = await apiFetch('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      setMessage(data.message);
      if (data.devResetUrl) setDevResetUrl(data.devResetUrl);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto my-6 sm:my-10 grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden shadow-2xl border border-slate-200/80 bg-white qrx-card-rise-3d-1">
      {/* Left Showcase Panel */}
      <div className="lg:col-span-5 relative overflow-hidden qrx-auth-panel text-white p-7 sm:p-9 flex flex-col justify-between gap-8">
        <div className="pointer-events-none absolute inset-0 qrx-fluted-glass opacity-55" />
        <div
          className="hidden sm:block pointer-events-none absolute -top-16 -right-12 w-48 h-48 rounded-full blur-3xl qrx-aura-2"
          style={{ background: 'radial-gradient(circle, rgba(240,90,64,0.5) 0%, transparent 70%)' }}
        />
        <div className="relative space-y-4">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-white/10 border border-white/20">
            <span className="w-2 h-2 rounded-full bg-cyan-300" />
            Account Recovery
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
            Get back into your workspace fast.
          </h2>
          <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed">
            We&apos;ll send a secure, single-use password reset link directly to your registered email. It expires automatically after 30 minutes.
          </p>
        </div>

        <div className="relative space-y-2.5 text-xs">
          {[
            { icon: '🔒', title: 'Single-Use Link', desc: 'Token invalidates immediately after reset' },
            { icon: '⏱️', title: '30-Minute Expiry', desc: 'Protects your account from old emails' },
            { icon: '🛡️', title: 'Session Refresh', desc: 'Signs out older devices automatically' },
          ].map((item) => (
            <div
              key={item.title}
              className="flex items-start gap-3 p-3 rounded-xl bg-white/10 border border-white/15"
            >
              <span className="text-base leading-none mt-0.5">{item.icon}</span>
              <div>
                <p className="font-bold text-white">{item.title}</p>
                <p className="text-[11px] text-slate-300">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center space-y-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#ff6b4a] via-[#f05a40] to-[#e11d48] text-white font-extrabold text-sm shadow-md">
              Q
            </span>
            <span className="text-xs font-bold uppercase tracking-widest text-[#d9482e]">
              Password Reset
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0a1526]">
            Forgot Password?
          </h1>
          <p className="text-sm text-slate-600">
            Enter your registered student email and we&apos;ll send you a secure reset link.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 text-sm font-medium text-red-800 bg-red-50 border border-red-200 p-3.5 rounded-xl">
            <span aria-hidden="true">⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="flex items-start gap-2.5 text-sm font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 p-3.5 rounded-xl">
            <span aria-hidden="true">✉️</span>
            <div className="space-y-1">
              <p>{message}</p>
              <p className="text-xs text-emerald-800/80">
                Also check your Spam / Promotions folder if it doesn&apos;t appear in 1–2 minutes.
              </p>
            </div>
          </div>
        )}

        {devResetUrl && (
          <div className="text-xs bg-amber-50 border border-amber-300 text-amber-900 p-3.5 rounded-xl space-y-1">
            <p className="font-bold">Local Dev Mode (SMTP not configured):</p>
            <a href={devResetUrl} className="underline break-all font-medium text-cyan-800">
              {devResetUrl}
            </a>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="forgot-email"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
            >
              Registered Email Address
            </label>
            <input
              id="forgot-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border-2 border-slate-300 bg-white px-4 py-3 text-sm font-medium text-[#020617] focus:border-[#f05a40] focus:ring-4 focus:ring-[#f05a40]/15 focus:outline-none transition"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full qrx-btn-coral-luxe py-3 px-6 rounded-xl text-sm font-bold disabled:opacity-50 cursor-pointer inline-flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                Sending Reset Link...
              </>
            ) : (
              'Send Reset Link →'
            )}
          </button>
        </form>

        <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-xs sm:text-sm font-semibold">
          <Link href="/login" className="text-slate-600 hover:text-[#0a1526]">
            ← Back to Login
          </Link>
          <Link href="/register" className="text-[#d9482e] hover:underline">
            Create Account
          </Link>
        </div>
      </div>
    </div>
  );
}
