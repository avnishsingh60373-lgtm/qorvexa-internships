'use client';

import { Suspense, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiFetch } from '../../lib/api';
import PasswordInput from '../../components/PasswordInput';
import { BounceLoader } from '../../components/MotionPrimitives';

function ResetForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const data = await apiFetch('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          token: token.trim(),
          password,
        }),
      });
      setMessage(data.message);
      setTimeout(() => router.push('/login'), 1500);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto my-6 sm:my-10 grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden shadow-2xl border border-slate-200/80 bg-white qrx-card-rise-3d-1">
      <div className="lg:col-span-5 relative overflow-hidden qrx-auth-panel text-white p-7 sm:p-9 flex flex-col justify-between gap-8">
        <div className="pointer-events-none absolute inset-0 qrx-fluted-glass opacity-55" />
        <div className="relative space-y-4">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-white/10 border border-white/20">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            Set New Password
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
            Choose a strong new password.
          </h2>
          <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed">
            Once updated, your reset link expires immediately and you&apos;ll be redirected to log in securely.
          </p>
        </div>
        <div className="relative p-3.5 rounded-xl bg-white/10 border border-white/15 text-xs text-slate-200 space-y-1">
          <p className="font-bold text-white">Password Tips</p>
          <p className="text-[11px]">Use at least 8 characters with a mix of letters, numbers, and symbols.</p>
        </div>
      </div>

      <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center space-y-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#ff6b4a] via-[#f05a40] to-[#e11d48] text-white font-extrabold text-sm shadow-md">
              Q
            </span>
            <span className="text-xs font-bold uppercase tracking-widest text-[#d9482e]">
              Secure Reset
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0a1526]">Reset Password</h1>
        </div>

        {error && (
          <div className="text-sm font-medium text-red-800 bg-red-50 border border-red-200 p-3.5 rounded-xl">
            ⚠️ {error}
          </div>
        )}
        {message && (
          <div className="text-sm font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 p-3.5 rounded-xl">
            ✅ {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border-2 border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-[#020617] focus:border-[#f05a40] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Reset Token
            </label>
            <input
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="w-full rounded-xl border-2 border-slate-300 bg-white px-4 py-2.5 text-sm font-mono text-[#020617] focus:border-[#f05a40] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              New Password
            </label>
            <PasswordInput
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <p className="text-[11px] text-slate-500 mt-1">Minimum 8 characters.</p>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full qrx-btn-coral-luxe py-3 px-6 rounded-xl text-sm font-bold disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Resetting...' : 'Reset Password →'}
          </button>
        </form>
        <div className="pt-3 border-t border-slate-200 text-center">
          <Link href="/login" className="text-sm text-slate-600 hover:text-[#0a1526] font-semibold">
            ← Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[calc(100dvh-10rem)] flex items-center justify-center px-4">
          <BounceLoader label="Loading reset form..." />
        </div>
      }
    >
      <ResetForm />
    </Suspense>
  );
}
