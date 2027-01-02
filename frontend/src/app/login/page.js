'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { apiFetch } from '../../lib/api';
import PasswordInput from '../../components/PasswordInput';

function getSafeNextUrl(raw) {
  if (!raw || typeof raw !== 'string') return '/dashboard';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return '/dashboard';
  }
  return trimmed;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = getSafeNextUrl(searchParams.get('next'));

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('qorvexa-auth-changed'));
      }
      router.push(nextUrl);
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
        <div className="pointer-events-none absolute inset-0 qrx-fluted-glass qrx-glass-shimmer-2 opacity-65" />
        <div
          className="hidden sm:block pointer-events-none absolute -top-16 -right-12 w-48 h-48 rounded-full blur-3xl qrx-aura-2"
          style={{ background: 'radial-gradient(circle, rgba(240,90,64,0.5) 0%, transparent 70%)' }}
        />
        <div className="relative space-y-4">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-white/10 border border-white/20 backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-emerald-400 qrx-dot-blink" />
            Student Portal
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
            Pick up right where you left off.
          </h2>
          <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed">
            Access your 3-phase internship workspaces, claim your daily streak coin, download offer letters, and share verified QR certificates.
          </p>
        </div>

        <div className="relative space-y-2.5 text-xs">
          {[
            { icon: '⚡', title: 'Daily Coin Vault', desc: '+1 coin every login • 340d = Free Cert' },
            { icon: '🚀', title: 'GitHub Project Tracks', desc: 'Hindi & English curated video guides' },
            { icon: '🏅', title: 'QR-Verified Certificates', desc: 'Instant PDF + public verify URL' },
          ].map((item, idx) => (
            <div
              key={item.title}
              className={`flex items-start gap-3 p-3 rounded-xl bg-white/10 border border-white/15 backdrop-blur-sm qrx-adm-row-reveal-${idx + 2}`}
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
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#f05a40] to-[#e11d48] text-white font-extrabold text-sm shadow-md qrx-coral-beam-2">
              Q
            </span>
            <span className="text-xs font-bold uppercase tracking-widest text-[#e0482e]">
              Welcome Back
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0a1526]">Student Login</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Sign in with your verified email to continue your internship journey.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 text-sm text-red-700 bg-red-50 border border-red-200 p-3.5 rounded-xl qrx-tilt-x-1">
            <span className="shrink-0 font-bold">!</span>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#0f172a]">
              Email Address
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <path d="m22 7-10 6L2 7" />
                </svg>
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full qrx-input-luxe rounded-xl pl-10 pr-4 py-3 text-sm text-[#020617]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#0f172a]">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-semibold text-[#e0482e] hover:text-[#0a1526] transition"
              >
                Forgot Password?
              </Link>
            </div>
            <PasswordInput
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full qrx-btn-coral-luxe py-3.5 rounded-xl text-sm font-bold tracking-wide disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                <span>Signing you in...</span>
              </>
            ) : (
              <>
                <span>Login to Dashboard</span>
                <span>→</span>
              </>
            )}
          </button>
        </form>

        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs sm:text-sm">
          <span className="text-slate-500">New to Qorvexa?</span>
          <Link
            href="/register"
            className="w-full sm:w-auto text-center qrx-btn-navy-luxe px-5 py-2.5 rounded-xl text-xs font-bold"
          >
            ✨ Create Free Student Account
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-600 text-center py-10">Loading portal...</p>}>
      <LoginForm />
    </Suspense>
  );
}
