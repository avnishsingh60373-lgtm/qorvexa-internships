'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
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
  const [menuOpen, setMenuOpen] = useState(true);
  const sidebarRef = useRef(null);
  const toggleBtnRef = useRef(null);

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

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutsideClick(e) {
      if (
        typeof window !== 'undefined' &&
        window.innerWidth < 768 &&
        sidebarRef.current &&
        !sidebarRef.current.contains(e.target) &&
        toggleBtnRef.current &&
        !toggleBtnRef.current.contains(e.target)
      ) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [menuOpen]);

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
        <Link href="/" className="inline-block mt-4 text-sm underline text-cyan-700">
          Return to Home
        </Link>
      </div>
    );
  }

  if (!admin) return null;

  return (
    <div className="space-y-6">
      {/* Top Bar matching Public Navbar */}
      <div className="bg-white border border-cyan-200 rounded-xl px-4 h-14 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <button
            ref={toggleBtnRef}
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle Admin Menu"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-cyan-300 bg-cyan-50 text-cyan-800 hover:bg-cyan-100 cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <span className="font-bold text-base text-[#0e2a33] flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-gradient-to-br from-cyan-600 to-teal-500 text-white text-xs font-extrabold">
              A
            </span>
            Qorvexa Admin Portal
          </span>
        </div>

        <div className="flex items-center gap-3 text-sm">
          <Link href="/" className="bg-cyan-50 border border-cyan-200 text-cyan-800 px-3 py-1.5 rounded-lg hover:bg-cyan-100 font-medium">
            Public Site →
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="bg-red-50 text-red-700 px-3 py-1.5 rounded-lg hover:bg-red-100 font-medium cursor-pointer"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        {menuOpen && (
          <aside
            ref={sidebarRef}
            className="w-full md:w-64 shrink-0 bg-gradient-to-b from-[#0e2a33] to-[#164e63] text-slate-100 rounded-2xl p-5 h-fit shadow-md border border-cyan-800"
          >
            <div className="pb-4 mb-4 border-b border-cyan-800/80 flex items-center gap-3">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-cyan-500 text-white font-extrabold text-sm">
                A
              </span>
              <div>
                <p className="font-bold text-sm text-white">{admin.name}</p>
                <p className="text-xs text-cyan-200 font-mono">{admin.userId}</p>
              </div>
            </div>
            <nav className="flex flex-col gap-1.5 text-sm">
              {ADMIN_LINKS.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={true}
                    className={`px-3.5 py-2.5 rounded-lg font-medium ${
                      active
                        ? 'bg-cyan-500 text-white font-semibold shadow-sm'
                        : 'text-cyan-100 hover:bg-cyan-800/60 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </aside>
        )}
        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </div>
  );
}
