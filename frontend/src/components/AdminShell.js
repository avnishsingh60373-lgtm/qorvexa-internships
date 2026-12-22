'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { apiFetch } from '../lib/api';

const ADMIN_LINKS = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/internships', label: 'Internships' },
  { href: '/admin/blogs', label: 'Blog Posts' },
  { href: '/admin/submissions', label: 'Submissions' },
  { href: '/admin/payments', label: 'Payments' },
  { href: '/admin/certificates', label: 'Certificates' },
  { href: '/admin/free-certificate', label: 'Generate Free Certificate' },
  { href: '/admin/settings', label: 'Settings' },
  { href: '/admin/audit-logs', label: 'Audit Logs' },
];

export default function AdminShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/admin/me')
      .then((d) => {
        setAdmin(d.admin);
        setLoading(false);
      })
      .catch((err) => {
        setLoading(false);
        if (err.status === 403) {
          setError('Forbidden (403): Student accounts cannot access the Admin Portal.');
        } else {
          router.replace('/admin/login');
        }
      });
  }, [router]);

  async function handleLogout() {
    await apiFetch('/admin/logout', { method: 'POST' });
    router.push('/admin/login');
  }

  if (loading) {
    return <p className="text-sm text-slate-600 py-8">Checking admin session...</p>;
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-800 p-6 rounded">
        <h1 className="font-bold text-lg mb-2">Access Denied</h1>
        <p className="text-sm">{error}</p>
        <Link href="/" className="inline-block mt-4 text-sm underline text-blue-700">
          Return to Home
        </Link>
      </div>
    );
  }

  if (!admin) return null;

  return (
    <div className="flex flex-col md:flex-row gap-6">
      <aside className="w-full md:w-60 shrink-0 bg-white border border-slate-200 rounded p-4 h-fit">
        <div className="pb-3 mb-3 border-b border-slate-200">
          <p className="text-xs text-slate-500">Signed in as</p>
          <p className="font-semibold text-sm">{admin.name}</p>
          <p className="text-xs text-slate-500">{admin.userId}</p>
        </div>
        <nav className="flex flex-col gap-1 text-sm">
          {ADMIN_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-2 rounded ${
                  active
                    ? 'bg-blue-700 text-white font-medium'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 px-3 py-2 rounded text-left text-red-600 hover:bg-red-50 cursor-pointer"
          >
            Logout
          </button>
        </nav>
      </aside>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}
