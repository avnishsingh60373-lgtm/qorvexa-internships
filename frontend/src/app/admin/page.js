'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../../components/AdminShell';
import { apiFetch } from '../../lib/api';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/admin/dashboard')
      .then((d) => setStats(d.stats))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <AdminShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {!stats ? (
          <p className="text-sm text-slate-600">Loading statistics...</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded p-5">
              <p className="text-xs text-slate-500">Verified Students</p>
              <p className="text-3xl font-bold mt-1">{stats.students}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded p-5">
              <p className="text-xs text-slate-500">Total Enrollments</p>
              <p className="text-3xl font-bold mt-1">{stats.enrollments}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded p-5">
              <p className="text-xs text-slate-500">Completed All 3 Phases</p>
              <p className="text-3xl font-bold mt-1">{stats.completions}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded p-5">
              <p className="text-xs text-slate-500">Pending Payments</p>
              <p className="text-3xl font-bold mt-1 text-amber-600">{stats.pendingPayments}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded p-5">
              <p className="text-xs text-slate-500">Free (Complimentary) Certificates</p>
              <p className="text-3xl font-bold mt-1">{stats.freeCertificates}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded p-5">
              <p className="text-xs text-slate-500">Total Revenue (INR)</p>
              <p className="text-3xl font-bold mt-1 text-green-700">Rs {stats.totalRevenue}</p>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
