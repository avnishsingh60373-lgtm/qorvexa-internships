'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { apiFetch } from '../lib/api';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/internships', label: 'Internships' },
  { href: '/blog', label: 'Blog' },
  { href: '/how-it-works', label: 'How It Works' },
  { href: '/verify', label: 'Verify Certificate' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
  { href: '/faq', label: 'FAQ' },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const isAdminRoute = pathname?.startsWith('/admin');

  useEffect(() => {
    if (isAdminRoute) return;
    apiFetch('/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => setUser(null));
  }, [isAdminRoute]);

  async function handleLogout() {
    await apiFetch('/auth/logout', { method: 'POST' });
    setUser(null);
    setMenuOpen(false);
    router.push('/');
  }

  if (isAdminRoute) {
    return (
      <header className="bg-slate-900 text-white border-b border-slate-800 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/admin" className="font-bold text-lg tracking-tight flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded bg-blue-600 text-white text-xs font-extrabold">
              Q
            </span>
            <span>Qorvexa Admin Portal</span>
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/" className="text-slate-300 hover:text-white">
              Public Site →
            </Link>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        {/* Left Corner: 3-line Menu Button + Brand */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Open Navigation Menu"
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            {menuOpen ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>

          <Link href="/" className="font-bold text-lg text-[#1e292e] tracking-tight flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-[#455359] text-white text-sm font-extrabold shadow-sm">
              Q
            </span>
            <span>Qorvexa Internships</span>
          </Link>
        </div>

        {/* Right Corner: Auth / Dashboard Quick Actions */}
        <div className="flex items-center gap-2.5 text-sm">
          {user ? (
            <>
              <Link
                href="/dashboard"
                className="bg-[#455359] text-white px-4 py-2 rounded-lg font-medium hover:bg-[#354045] shadow-sm"
              >
                Dashboard
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="text-slate-600 hover:text-red-600 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 cursor-pointer font-medium"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-slate-700 hover:text-blue-700 px-3 py-1.5 rounded-lg hover:bg-slate-100 font-medium"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="bg-[#455359] text-white px-4 py-2 rounded-lg font-medium hover:bg-[#354045] shadow-sm"
              >
                Register
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Left Navigation Drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full shadow-xl border-r border-slate-200 p-5 flex flex-col justify-between z-10">
            <div>
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200">
                <span className="font-bold text-slate-900 flex items-center gap-2">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded bg-[#455359] text-white text-xs font-extrabold">
                    Q
                  </span>
                  Menu
                </span>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close Menu"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <nav className="flex flex-col gap-1 text-sm">
                {NAV_LINKS.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className={`px-3.5 py-2.5 rounded-lg font-medium ${
                        active
                          ? 'bg-[#e6eef1] text-[#2f3b40] font-semibold'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="pt-4 border-t border-slate-200 flex flex-col gap-2 text-sm">
              {user ? (
                <>
                  <Link
                    href="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="bg-blue-700 text-white text-center py-2.5 rounded-lg font-medium hover:bg-blue-800"
                  >
                    Student Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="text-red-600 text-center py-2 rounded-lg hover:bg-red-50 font-medium cursor-pointer"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMenuOpen(false)}
                    className="border border-slate-300 text-center py-2 rounded-lg font-medium text-slate-800 hover:bg-slate-50"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMenuOpen(false)}
                    className="bg-blue-700 text-white text-center py-2 rounded-lg font-medium hover:bg-blue-800"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
