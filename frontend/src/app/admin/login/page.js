'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiFetch } from '../../../lib/api';
import PasswordInput from '../../../components/PasswordInput';

export default function AdminLoginPage() {
  const router = useRouter();
  const [step, setStep] = useState('credentials'); // 'credentials' | 'setup-email' | 'otp'
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [emailMasked, setEmailMasked] = useState('');
  const [sessionRole, setSessionRole] = useState('');
  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLoginSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    setDevOtp('');
    try {
      const payload = { userId, password };
      if (email.trim()) payload.email = email.trim();
      const res = await apiFetch('/admin/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (res.requiresEmailSetup) {
        setMessage(res.message);
        setStep('setup-email');
        return;
      }
      if (res.requiresOtp) {
        setEmailMasked(res.emailMasked || '');
        setSessionRole(res.sessionRole || 'main');
        setMessage(res.message);
        if (res.devOtp) setDevOtp(res.devOtp);
        setStep('otp');
        return;
      }
      router.push('/admin');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    try {
      await apiFetch('/admin/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ userId, otp, ...(email.trim() ? { email: email.trim() } : {}) }),
      });
      router.push('/admin');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleResendOtp() {
    setLoading(true);
    setError('');
    setMessage('');
    setDevOtp('');
    try {
      const res = await apiFetch('/admin/resend-otp', {
        method: 'POST',
        body: JSON.stringify({ userId, ...(email.trim() ? { email: email.trim() } : {}) }),
      });
      setMessage(res.message);
      if (res.devOtp) setDevOtp(res.devOtp);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto my-8 grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden shadow-2xl border border-slate-200/80 bg-white qrx-card-rise-3d-1">
      {/* Left Security Showcase */}
      <div className="lg:col-span-5 relative overflow-hidden qrx-auth-panel text-white p-7 sm:p-9 flex flex-col justify-between gap-8">
        <div className="pointer-events-none absolute inset-0 qrx-fluted-glass qrx-glass-shimmer-1 opacity-70" />
        <div
          className="pointer-events-none absolute -top-14 -right-12 w-48 h-48 rounded-full blur-3xl qrx-aura-3"
          style={{ background: 'radial-gradient(circle, rgba(6,182,212,0.45) 0%, transparent 70%)' }}
        />

        <div className="relative space-y-4">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-white/10 border border-cyan-300/30 text-cyan-200">
            <span className="w-2 h-2 rounded-full bg-cyan-400 qrx-dot-blink" />
            Protected Admin Gate
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
            Two-step Gmail verified security.
          </h2>
          <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed">
            Every administrator sign-in is protected by an isolated JWT cookie, 5-attempt lockout protection, and a 6-digit Gmail OTP check.
          </p>
        </div>

        <div className="relative space-y-2.5 text-xs">
          {[
            { icon: '🔐', title: 'Step 1 • Admin Credentials', desc: 'User ID + Password with lockout guard' },
            { icon: '📧', title: 'Step 2 • Gmail OTP Code', desc: '6-digit expiring verification code' },
            { icon: '🧾', title: 'Full Audit Logging', desc: 'Every login & action is recorded' },
          ].map((item, idx) => (
            <div
              key={item.title}
              className={`flex items-start gap-3 p-3 rounded-xl bg-white/10 border border-white/15 backdrop-blur-sm qrx-adm-row-reveal-${idx + 1}`}
            >
              <span className="text-base leading-none mt-0.5">{item.icon}</span>
              <div>
                <p className="font-bold text-white">{item.title}</p>
                <p className="text-[11px] text-slate-300">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <Link
          href="/"
          className="relative text-xs font-semibold text-cyan-200 hover:text-white inline-flex items-center gap-1"
        >
          ← Back to Public Website
        </Link>
      </div>

      {/* Right Sign-In & OTP Panel */}
      <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center space-y-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-600 to-teal-600 text-white font-extrabold text-sm shadow-md qrx-cyan-orbit-2">
              A
            </span>
            <span className="text-xs font-bold uppercase tracking-widest text-cyan-700">
              {step === 'otp'
                ? 'Gmail 2FA Verification'
                : step === 'setup-email'
                ? 'Link Admin Gmail'
                : 'Qorvexa Command Center'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0a1526]">
            {step === 'otp'
              ? 'Verify Admin OTP'
              : step === 'setup-email'
              ? 'Link Your Gmail'
              : 'Admin Portal Sign In'}
          </h1>
        </div>

        {error && (
          <div className="text-xs sm:text-sm text-red-700 bg-red-50 border border-red-200 p-3.5 rounded-xl font-medium">
            {error}
          </div>
        )}
        {message && (
          <div className="text-xs sm:text-sm text-cyan-900 bg-cyan-50 border border-cyan-200 p-3.5 rounded-xl font-medium space-y-1.5">
            <p>{message}</p>
            {devOtp && (
              <p className="font-mono text-xs bg-white border border-cyan-300 px-3 py-1.5 rounded-lg inline-block">
                Dev Mode Admin OTP: <strong className="tracking-widest text-sm text-[#0a1526]">{devOtp}</strong>
              </p>
            )}
          </div>
        )}

        {step === 'credentials' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#0f172a]">
                Admin User ID
              </label>
              <input
                type="text"
                required
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                className="w-full qrx-input-luxe rounded-xl px-4 py-3 text-sm font-mono text-[#020617]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#0f172a]">
                Password
              </label>
              <PasswordInput
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#0f172a]">
                Your Gmail (Main Admin or Co-Admin)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter Main Admin or Co-Admin Gmail"
                className="w-full qrx-input-luxe rounded-xl px-4 py-3 text-sm text-[#020617]"
              />
              <p className="text-[11px] text-slate-500">
                Both Main Admin &amp; Co-Admin use the same User ID and Password. Enter your Gmail to receive your role-specific OTP.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full qrx-btn-navy-luxe py-3.5 rounded-xl text-sm font-bold disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <span>Continue with Gmail OTP</span>
                  <span>→</span>
                </>
              )}
            </button>
          </form>
        )}

        {step === 'setup-email' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <p className="text-xs sm:text-sm text-slate-600">
              No Gmail address is linked to <strong>{userId}</strong> yet. Enter your Gmail address below to receive your 6-digit verification code.
            </p>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#0f172a]">
                Admin Gmail Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full qrx-input-luxe rounded-xl px-4 py-3 text-sm text-[#020617]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full qrx-btn-coral-luxe py-3.5 rounded-xl text-sm font-bold disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Sending OTP...' : 'Link Gmail & Send 6-Digit OTP →'}
            </button>
            <button
              type="button"
              onClick={() => setStep('credentials')}
              className="w-full border border-slate-200 bg-slate-50 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              ← Back
            </button>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs sm:text-sm text-slate-600 flex flex-wrap items-center justify-between gap-2">
              <span>
                Enter the 6-digit verification code sent to{' '}
                <strong className="text-[#0a1526]">{emailMasked || 'your Admin Gmail'}</strong>.
              </span>
              {sessionRole && (
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                    sessionRole === 'co_admin'
                      ? 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                      : 'bg-amber-100 text-amber-800 border border-amber-200'
                  }`}
                >
                  {sessionRole === 'co_admin' ? 'Co-Admin' : 'Main Admin'}
                </span>
              )}
            </div>
            <input
              type="text"
              required
              maxLength={6}
              inputMode="numeric"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="••••••"
              className="w-full qrx-input-luxe rounded-2xl px-4 py-4 text-2xl tracking-[0.55em] text-center font-mono font-bold text-[#0a1526]"
            />
            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="w-full qrx-btn-coral-luxe py-3.5 rounded-xl text-sm font-bold disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Verifying OTP...' : 'Verify Gmail & Enter Admin Portal →'}
            </button>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={loading}
                className="flex-1 border border-slate-300 bg-white py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Resend OTP
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep('credentials');
                  setOtp('');
                  setDevOtp('');
                }}
                className="flex-1 border border-slate-200 bg-slate-50 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                ← Start Over
              </button>
            </div>
          </form>
        )}

        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 text-[11px] text-slate-600 leading-relaxed">
          <strong className="text-[#0a1526]">Gmail SMTP Setup:</strong> Set{' '}
          <code className="bg-white border border-slate-200 px-1 rounded">SMTP_HOST=smtp.gmail.com</code>,{' '}
          <code className="bg-white border border-slate-200 px-1 rounded">SMTP_USER</code>, and your Gmail App Password in{' '}
          <code className="bg-white border border-slate-200 px-1 rounded">.env</code>. In local dev without SMTP, a temporary Dev OTP appears automatically above.
        </div>
      </div>
    </div>
  );
}
