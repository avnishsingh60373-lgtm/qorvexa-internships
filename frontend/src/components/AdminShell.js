'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { apiFetch } from '../lib/api';

const ADMIN_LINKS = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/internships', label: 'Internships' },
  { href: '/admin/blogs', label: 'Blog Posts' },
  { href: '/admin/submissions', label: 'Submissions & Phases' },
  { href: '/admin/payments', label: 'Payments' },
  { href: '/admin/certificates', label: 'Certificates' },
  { href: '/admin/free-certificate', label: 'Generate Free Certificate' },
  { href: '/admin/settings', label: 'Settings' },
  { href: '/admin/audit-logs', label: 'Audit Logs' },
];

let cachedAdmin = null;

export default function AdminShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [admin, setAdmin] = useState(cachedAdmin);
  const [loading, setLoading] = useState(!cachedAdmin);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/admin/me')
      .then((d) => {
        cachedAdmin = d.admin;
        setAdmin(d.admin);
        setLoading(false);
      })
      .catch((err) => {
        cachedAdmin = null;
        setLoading(false);
        if (err.status === 403) {
          setError('Forbidden (403): Student accounts cannot access the Admin Portal.');
        } else {
          router.replace('/admin/login');
        }
      });
  }, [router]);

  async function handleLogout() {
    cachedAdmin = null;
    await apiFetch('/admin/logout', { method: 'POST' });
    router.push('/admin/login');
  }

  if (loading) {
    return <p className="text-sm text-slate-600 py-8">Checking admin session...</p>;
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-800 p-6 rounded-xl">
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
      <aside className="w-full md:w-64 shrink-0 bg-[#2c363b] text-slate-200 rounded-2xl p-5 h-fit shadow-md border border-[#3e4b51]">
        <div className="pb-4 mb-4 border-b border-[#3e4b51] flex items-center gap-3">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#5c6f77] text-white font-extrabold text-sm">
            A
          </span>
          <div>
            <p className="font-bold text-sm text-white">{admin.name}</p>
            <p className="text-xs text-slate-400 font-mono">{admin.userId}</p>
          </div>
        </div>
        <nav className="flex flex-col gap-1 text-sm">
          {ADMIN_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3.5 py-2.5 rounded-lg font-medium ${
                  active
                    ? 'bg-[#5c6f77] text-white shadow-sm'
                    : 'text-slate-300 hover:bg-[#3e4b51] hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={handleLogout}
            className="mt-4 px-3.5 py-2.5 rounded-lg text-left text-red-400 hover:bg-red-950/50 hover:text-red-300 cursor-pointer font-medium"
          >
            Logout
          </button>
        </nav>
      </aside>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}
