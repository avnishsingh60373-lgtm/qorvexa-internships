'use client';

import { useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '../../lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const data = await apiFetch('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setMessage(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto bg-white border border-slate-200 rounded p-6 space-y-4">
      <h1 className="text-2xl font-bold">Forgot Password</h1>
      <p className="text-sm text-slate-600">Enter your registered email to receive a reset link.</p>
      {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded">{error}</p>}
      {message && <p className="text-sm text-green-700 bg-green-50 border border-green-200 p-3 rounded">{message}</p>}

      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="w-full border border-slate-300 rounded px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-cyan-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-cyan-700 cursor-pointer shadow-xs"
        >
          {loading ? 'Sending...' : 'Send Reset Link'}
        </button>
      </form>
      <Link href="/login" className="block text-center text-sm text-cyan-700 hover:text-cyan-900 font-medium">
        Back to Login
      </Link>
    </div>
  );
}
