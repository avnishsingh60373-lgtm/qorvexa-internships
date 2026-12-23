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
    <div className="max-w-md mx-auto my-10 bg-white border border-cyan-200 rounded-2xl overflow-hidden shadow-lg">
      <div
        className="p-6 text-white"
        style={{ background: 'linear-gradient(135deg, #0e2a33 0%, #0e7490 55%, #06b6d4 100%)' }}
      >
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/15 border border-white/25 text-white text-lg font-extrabold shadow-xs">
            Q
          </span>
          <div>
            <p className="text-[11px] uppercase tracking-widest text-cyan-200 font-semibold">
              Qorvexa Security Gate
            </p>
            <h1 className="text-xl font-extrabold text-white">Admin Portal Sign In</h1>
          </div>
        </div>
        <p className="text-xs text-cyan-100 mt-3 leading-relaxed">
          Restricted to the authorized administrator account. Separate JWT cookie &amp; 5-attempt lockout protection active.
        </p>
      </div>

      <div className="p-6 space-y-4">
        {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded-lg">{error}</p>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#0e2a33] mb-1.5">Admin User ID</label>
            <input
              type="text"
              required
              placeholder="Enter admin user ID"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              className="w-full border border-cyan-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#0e2a33] mb-1.5">Password</label>
            <PasswordInput
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-cyan-600 to-teal-600 text-white py-2.5 rounded-lg text-sm font-semibold hover:from-cyan-700 hover:to-teal-700 disabled:opacity-50 cursor-pointer shadow-sm"
          >
            {loading ? 'Verifying Credentials...' : 'Sign In to Admin Portal →'}
          </button>
        </form>
      </div>
    </div>
  );
}
