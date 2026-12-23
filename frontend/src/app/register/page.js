'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiFetch } from '../../lib/api';
import PasswordInput from '../../components/PasswordInput';

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState('register'); // 'register' | 'otp'
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    college: '',
    password: '',
    referralCode: '',
  });

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const ref = params.get('ref');
      if (ref) {
        setForm((prev) => ({ ...prev, referralCode: ref.trim().toUpperCase() }));
      }
    } catch {
      // ignore
    }
  }, []);
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function handleRegister(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const data = await apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setMessage(
        data.devOtp
          ? `${data.message} (SMTP not set in .env — Dev OTP: ${data.devOtp})`
          : data.message
      );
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
    try {
      const data = await apiFetch('/auth/resend-otp', {
        method: 'POST',
        body: JSON.stringify({ email: form.email }),
      });
      setMessage(
        data.devOtp
          ? `${data.message} (SMTP not set in .env — Dev OTP: ${data.devOtp})`
          : data.message
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto bg-white border border-slate-200 rounded p-6 space-y-4">
      <h1 className="text-2xl font-bold">
        {step === 'register' ? 'Student Registration' : 'Verify Email OTP'}
      </h1>

      {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded">{error}</p>}
      {message && <p className="text-sm text-green-700 bg-green-50 border border-green-200 p-3 rounded">{message}</p>}

      {step === 'register' ? (
        <form onSubmit={handleRegister} className="space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1">Full Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full border border-slate-300 rounded px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full border border-slate-300 rounded px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Phone</label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full border border-slate-300 rounded px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">College / Institution</label>
            <input
              type="text"
              required
              value={form.college}
              onChange={(e) => setForm({ ...form, college: e.target.value })}
              className="w-full border border-slate-300 rounded px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password (min 6 chars)</label>
            <PasswordInput
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Referral Code (Optional)</label>
            <input
              type="text"
              placeholder="e.g. QRX-A1B2C3"
              value={form.referralCode}
              onChange={(e) => setForm({ ...form, referralCode: e.target.value.toUpperCase() })}
              className="w-full border border-slate-300 rounded px-3 py-2 text-sm uppercase"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-cyan-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-cyan-700 disabled:opacity-50 cursor-pointer shadow-xs"
          >
            {loading ? 'Registering...' : 'Register & Send OTP'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="space-y-3">
          <p className="text-sm text-slate-600">
            Enter the 6-digit OTP sent to <strong>{form.email}</strong>.
          </p>
          <input
            type="text"
            required
            maxLength={6}
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            placeholder="6-digit OTP"
            className="w-full border border-slate-300 rounded px-3 py-2 text-sm tracking-widest text-center font-mono"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-cyan-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-cyan-700 disabled:opacity-50 cursor-pointer shadow-xs"
          >
            {loading ? 'Verifying...' : 'Verify OTP & Continue'}
          </button>
          <button
            type="button"
            onClick={handleResendOtp}
            disabled={loading}
            className="w-full border border-slate-300 py-2 rounded text-sm hover:bg-slate-50 cursor-pointer"
          >
            Resend OTP
          </button>
        </form>
      )}

      <p className="text-sm text-slate-600 text-center">
        Already have an account?{' '}
        <Link href="/login" className="text-cyan-700 hover:text-cyan-900 font-medium">
          Login
        </Link>
      </p>
    </div>
  );
}
