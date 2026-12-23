'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '../../../lib/api';
import PasswordInput from '../../../components/PasswordInput';

export default function AdminLoginPage() {
  const router = useRouter();
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await apiFetch('/admin/login', {
        method: 'POST',
        body: JSON.stringify({ userId, password }),
      });
      router.push('/admin');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto bg-white border border-cyan-100 rounded-2xl p-6 space-y-4 my-8 shadow-sm">
      <div className="flex items-center gap-2.5">
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-600 to-teal-500 text-white text-sm font-extrabold">
          A
        </span>
        <h1 className="text-2xl font-bold text-[#0e2a33]">Admin Login</h1>
      </div>
      <p className="text-xs text-slate-500">
        Restricted to the seeded administrator account. Account locks after 5 failed attempts.
      </p>

      {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded-lg">{error}</p>}

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Admin User ID</label>
          <input
            type="text"
            required
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className="w-full border border-cyan-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-cyan-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
          <PasswordInput
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-cyan-600 text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-cyan-700 disabled:opacity-50 cursor-pointer shadow-xs"
        >
          {loading ? 'Signing in...' : 'Sign In to Admin Portal'}
        </button>
      </form>
    </div>
  );
}
