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
    <div className="max-w-md mx-auto bg-white border border-slate-200 rounded p-6 space-y-4">
      <h1 className="text-2xl font-bold">Reset Password</h1>
      {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded">{error}</p>}
      {message && <p className="text-sm text-green-700 bg-green-50 border border-green-200 p-3 rounded">{message}</p>}

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="block text-sm font-medium mb-1">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-slate-300 rounded px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Reset Token</label>
          <input
            type="text"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="w-full border border-slate-300 rounded px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">New Password</label>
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
          className="w-full bg-cyan-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-cyan-700 cursor-pointer shadow-xs"
        >
          {loading ? 'Resetting...' : 'Reset Password'}
        </button>
      </form>
      <Link href="/login" className="block text-center text-sm text-cyan-700 hover:text-cyan-900 font-medium">
        Back to Login
      </Link>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<BounceLoader label="Loading reset form..." />}>
      <ResetForm />
    </Suspense>
  );
}
