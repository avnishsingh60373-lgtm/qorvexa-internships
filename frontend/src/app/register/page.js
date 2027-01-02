'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiFetch } from '../../lib/api';
import PasswordInput from '../../components/PasswordInput';
import UniversitySelect from '../../components/UniversitySelect';

function getPasswordStrength(pw) {
  if (!pw) return { score: 0, label: '', color: 'bg-slate-200', text: 'text-slate-600' };
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw) && /[0-9]/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-red-500', text: 'text-red-600' };
  if (score === 2) return { score: 2, label: 'Fair', color: 'bg-amber-500', text: 'text-amber-600' };
  if (score === 3) return { score: 3, label: 'Good', color: 'bg-cyan-500', text: 'text-cyan-700' };
  return { score: 4, label: 'Strong', color: 'bg-emerald-500', text: 'text-emerald-700' };
}

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState('register'); // 'register' | 'otp'
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    age: '',
    college: '',
    password: '',
    referralCode: '',
    acceptTerms: false,
    acceptDataConsent: false,
    guardianConsent: false,
  });
  const [hasAutoRef, setHasAutoRef] = useState(false);
  const [totalTracks, setTotalTracks] = useState(0);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const ref = params.get('ref');
      if (ref) {
        setForm((prev) => ({ ...prev, referralCode: ref.trim().toUpperCase() }));
        setHasAutoRef(true);
      }
    } catch {
      // ignore
    }
    apiFetch('/public/settings')
      .then((s) => {
        if (typeof s?.totalInternships === 'number') setTotalTracks(s.totalInternships);
      })
      .catch(() => {});
  }, []);

  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const otpInputRef = useRef(null);

  useEffect(() => {
    if (step === 'otp') {
      requestAnimationFrame(() => otpInputRef.current?.focus());
    }
  }, [step]);

  const strength = getPasswordStrength(form.password);

  const parsedAge = form.age === '' ? null : Number(form.age);
  const isMinor = parsedAge !== null && !Number.isNaN(parsedAge) && parsedAge >= 13 && parsedAge < 18;
  const consentsReady =
    form.acceptTerms &&
    form.acceptDataConsent &&
    parsedAge !== null &&
    parsedAge >= 13 &&
    parsedAge <= 100 &&
    (!isMinor || form.guardianConsent);

  async function handleRegister(e) {
    e.preventDefault();
    if (!consentsReady) {
      setError('Please enter your age (13+) and accept all required consent checkboxes.');
      return;
    }
    setLoading(true);
    setError('');
    setMessage('');
    setDevOtp('');
    try {
      const data = await apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ ...form, age: Number(form.age) }),
      });
      setMessage(data.message);
      if (data.devOtp) setDevOtp(data.devOtp);
      setStep('otp');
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
      await apiFetch('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email: form.email, otp }),
      });
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('qorvexa-auth-changed'));
      }
      router.push('/dashboard');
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
      const data = await apiFetch('/auth/resend-otp', {
        method: 'POST',
        body: JSON.stringify({ email: form.email }),
      });
      setMessage(data.message);
      if (data.devOtp) setDevOtp(data.devOtp);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto my-5 sm:my-8 grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden shadow-2xl border border-slate-200/80 bg-white qrx-card-rise-3d-2">
      {/* Left Brand Showcase */}
      <div className="lg:col-span-5 relative overflow-hidden qrx-auth-panel text-white p-7 sm:p-9 flex flex-col justify-between gap-7">
        <div className="pointer-events-none absolute inset-0 qrx-fluted-glass qrx-glass-shimmer-3 opacity-70" />
        <div
          className="hidden sm:block pointer-events-none absolute -bottom-16 -left-12 w-52 h-52 rounded-full blur-3xl qrx-aura-4"
          style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.45) 0%, transparent 70%)' }}
        />

        <div className="relative space-y-4">
          <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-white/10 border border-white/20 backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-[#f05a40] qrx-dot-blink" />
            Free Enrollment
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
            Launch your engineering portfolio today.
          </h2>
          <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed">
            Register in under 60 seconds, verify your email OTP, and unlock{' '}
            {totalTracks > 0 ? `${totalTracks} ` : ''}hands-on internship tracks with instant Offer Letters.
          </p>
        </div>

        {/* Animated 2-Step Progress */}
        <div className="relative space-y-3">
          <div className={`flex items-center gap-3 p-3.5 rounded-xl border transition ${step === 'register' ? 'bg-white/15 border-white/30' : 'bg-emerald-500/20 border-emerald-300/40'}`}>
            <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold ${step === 'register' ? 'bg-[#f05a40] text-white' : 'bg-emerald-400 text-[#0a1526]'}`}>
              {step === 'register' ? '1' : '✓'}
            </span>
            <div>
              <p className="text-xs font-bold text-white">Create Account</p>
              <p className="text-[11px] text-slate-300">Basic details &amp; college info</p>
            </div>
          </div>

          <div className={`flex items-center gap-3 p-3.5 rounded-xl border transition ${step === 'otp' ? 'bg-white/15 border-[#f05a40]/60 qrx-coral-beam-1' : 'bg-white/5 border-white/10 opacity-75'}`}>
            <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold ${step === 'otp' ? 'bg-[#f05a40] text-white' : 'bg-white/15 text-slate-200'}`}>
              2
            </span>
            <div>
              <p className="text-xs font-bold text-white">Verify Email OTP</p>
              <p className="text-[11px] text-slate-300">6-digit code sent to your inbox</p>
            </div>
          </div>
        </div>

        <div className="relative flex flex-wrap gap-2 text-[11px] font-semibold">
          <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15">✓ Instant Offer Letter</span>
          <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15">✓ Public Portfolio</span>
          <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15">✓ QR Certificate</span>
        </div>
      </div>

      {/* Right Cool Form Panel */}
      <div className="lg:col-span-7 p-6 sm:p-9 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#e0482e]">
              {step === 'register' ? 'Step 1 of 2 • Student Sign Up' : 'Step 2 of 2 • Email Verification'}
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0a1526] mt-0.5">
              {step === 'register' ? 'Create Your Account' : 'Enter 6-Digit OTP'}
            </h1>
          </div>
          <span className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-xl bg-orange-50 border border-orange-200 text-[#e0482e] font-extrabold">
            {step === 'register' ? '✨' : '✉'}
          </span>
        </div>

        {error && (
          <div className="text-xs sm:text-sm text-red-700 bg-red-50 border border-red-200 p-3 rounded-xl font-medium">
            {error}
          </div>
        )}
        {message && (
          <div className="text-xs sm:text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 p-3 rounded-xl font-medium space-y-1.5">
            <p>{message}</p>
            {devOtp && (
              <p className="font-mono text-xs bg-white border border-emerald-300 px-3 py-1.5 rounded-lg inline-block">
                Dev Mode OTP: <strong className="tracking-widest text-sm">{devOtp}</strong>
              </p>
            )}
          </div>
        )}

        {step === 'register' ? (
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0f172a]">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full qrx-input-luxe rounded-xl px-3.5 py-2.5 text-sm text-[#020617]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0f172a]">
                  Phone (Optional)
                </label>
                <input
                  type="tel"
                  inputMode="tel"
                  placeholder="10-digit Indian mobile"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full qrx-input-luxe rounded-xl px-3.5 py-2.5 text-sm text-[#020617]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0f172a]">
                  Email / Gmail Address
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full qrx-input-luxe rounded-xl px-3.5 py-2.5 text-sm text-[#020617]"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0f172a]">
                  Age (Years)
                </label>
                <input
                  type="number"
                  required
                  min={13}
                  max={100}
                  value={form.age}
                  onChange={(e) => setForm({ ...form, age: e.target.value })}
                  placeholder="e.g. 20"
                  className="w-full qrx-input-luxe rounded-xl px-3.5 py-2.5 text-sm text-[#020617]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0f172a]">
                University / College (Search All India)
              </label>
              <UniversitySelect
                required
                value={form.college}
                onChange={(college) => setForm({ ...form, college })}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0f172a]">
                  Password (min 8 chars)
                </label>
                {strength.label && (
                  <span className={`text-[11px] font-bold ${strength.text}`}>{strength.label}</span>
                )}
              </div>
              <PasswordInput
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              {form.password && (
                <div className="grid grid-cols-4 gap-1.5 pt-0.5">
                  {[1, 2, 3, 4].map((lvl) => (
                    <div
                      key={lvl}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        strength.score >= lvl ? strength.color : 'bg-slate-200'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl bg-gradient-to-r from-cyan-50/80 to-orange-50/60 border border-cyan-200/70 p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-cyan-900">
                  🎁 Referral Code (Optional)
                </label>
                {hasAutoRef && (
                  <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                    Auto-applied
                  </span>
                )}
              </div>
              <input
                type="text"
                value={form.referralCode}
                onChange={(e) => setForm({ ...form, referralCode: e.target.value.toUpperCase() })}
                className="w-full bg-white border-2 border-slate-300 rounded-lg px-3 py-2 text-sm text-[#020617] font-semibold uppercase font-mono tracking-wider"
              />
            </div>

            {/* Mandatory Privacy & Consent Checkboxes */}
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5 text-xs text-slate-700">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={form.acceptTerms}
                  onChange={(e) => setForm({ ...form, acceptTerms: e.target.checked })}
                  className="mt-0.5 w-4 h-4 accent-[#f05a40] shrink-0 cursor-pointer"
                />
                <span>
                  I accept the{' '}
                  <Link href="/terms" target="_blank" rel="noopener noreferrer" className="font-bold text-cyan-800 underline">
                    Terms of Service
                  </Link>{' '}
                  and{' '}
                  <Link href="/privacy" target="_blank" rel="noopener noreferrer" className="font-bold text-cyan-800 underline">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={form.acceptDataConsent}
                  onChange={(e) => setForm({ ...form, acceptDataConsent: e.target.checked })}
                  className="mt-0.5 w-4 h-4 accent-[#f05a40] shrink-0 cursor-pointer"
                />
                <span>
                  I consent to Qorvexa securely storing my personal data (with{' '}
                  <strong>AES-256-GCM encryption</strong> on sensitive fields) for OTP login,
                  internship tracking, and certificate issuance. I can delete my account anytime.
                </span>
              </label>

              {isMinor && (
                <label className="flex items-start gap-2.5 cursor-pointer bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-amber-950">
                  <input
                    type="checkbox"
                    required
                    checked={form.guardianConsent}
                    onChange={(e) => setForm({ ...form, guardianConsent: e.target.checked })}
                    className="mt-0.5 w-4 h-4 accent-amber-600 shrink-0 cursor-pointer"
                  />
                  <span>
                    <strong>Parent / Guardian Consent (Under 18):</strong> I confirm that my parent
                    or legal guardian has reviewed and approved my participation on Qorvexa.
                  </span>
                </label>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !consentsReady}
              className="w-full qrx-btn-coral-luxe py-3.5 rounded-xl text-sm font-bold tracking-wide disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  <span>Creating Account...</span>
                </>
              ) : (
                <>
                  <span>Register &amp; Send OTP</span>
                  <span>→</span>
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 text-xs sm:text-sm text-slate-600">
              We sent a 6-digit verification code to <strong className="text-[#0a1526]">{form.email}</strong>. Enter it below to unlock your Student Dashboard.
            </div>
            <input
              ref={otpInputRef}
              type="text"
              required
              autoFocus
              autoComplete="one-time-code"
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
              {loading ? 'Verifying Code...' : 'Verify OTP & Open Dashboard →'}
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
                onClick={() => setStep('register')}
                className="flex-1 border border-slate-200 bg-slate-50 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                ← Edit Details
              </button>
            </div>
          </form>
        )}

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs sm:text-sm">
          <span className="text-slate-500">Already registered?</span>
          <Link
            href="/login"
            className="font-bold text-[#e0482e] hover:text-[#0a1526] transition inline-flex items-center gap-1"
          >
            Login here →
          </Link>
        </div>
      </div>
    </div>
  );
}
