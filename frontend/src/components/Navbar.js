'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { apiFetch } from '../lib/api';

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
  }, [pathname, isAdminRoute]);

  async function handleLogout() {
    await apiFetch('/auth/logout', { method: 'POST' });
    setUser(null);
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

  const navLinkClass = (href) =>
    `px-2 py-1 rounded text-sm font-medium ${
      pathname === href
        ? 'text-blue-700 bg-blue-50'
        : 'text-slate-700 hover:text-blue-700 hover:bg-slate-100'
    }`;

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="font-bold text-lg text-slate-900 tracking-tight flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-blue-700 text-white text-sm font-extrabold shadow-sm">
            Q
          </span>
          <span>Qorvexa Internships</span>
        </Link>

        <button
          type="button"
          className="md:hidden border border-slate-300 rounded px-2.5 py-1 text-sm font-medium"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Toggle Menu"
        >
          Menu
        </button>

        <nav className="hidden md:flex items-center gap-3">
          <Link href="/" className={navLinkClass('/')}>
            Home
          </Link>
          <Link href="/internships" className={navLinkClass('/internships')}>
            Internships
          </Link>
          <Link href="/blog" className={navLinkClass('/blog')}>
            Blog
          </Link>
          <Link href="/how-it-works" className={navLinkClass('/how-it-works')}>
            How It Works
          </Link>
          <Link href="/verify" className={navLinkClass('/verify')}>
            Verify Certificate
          </Link>
          <Link href="/about" className={navLinkClass('/about')}>
            About
          </Link>
          <Link href="/contact" className={navLinkClass('/contact')}>
            Contact
          </Link>

          <div className="h-5 w-px bg-slate-200 mx-1" />

          {user ? (
            <>
              <Link
                href="/dashboard"
                className="bg-blue-700 text-white px-4 py-1.5 rounded-md text-sm font-medium hover:bg-blue-800 shadow-sm"
              >
                Dashboard
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="text-sm text-slate-600 hover:text-red-600 px-2 py-1 cursor-pointer"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className={navLinkClass('/login')}>
                Login
              </Link>
              <Link
                href="/register"
                className="bg-blue-700 text-white px-4 py-1.5 rounded-md text-sm font-medium hover:bg-blue-800 shadow-sm"
              >
                Register
              </Link>
            </>
          )}
        </nav>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 flex flex-col gap-2 text-sm">
          <Link href="/" onClick={() => setMenuOpen(false)}>
            Home
          </Link>
          <Link href="/internships" onClick={() => setMenuOpen(false)}>
            Internships
          </Link>
          <Link href="/blog" onClick={() => setMenuOpen(false)}>
            Blog
          </Link>
          <Link href="/how-it-works" onClick={() => setMenuOpen(false)}>
            How It Works
          </Link>
          <Link href="/verify" onClick={() => setMenuOpen(false)}>
            Verify Certificate
          </Link>
          <Link href="/about" onClick={() => setMenuOpen(false)}>
            About
          </Link>
          <Link href="/contact" onClick={() => setMenuOpen(false)}>
            Contact
          </Link>
          {user ? (
            <>
              <Link href="/dashboard" className="font-semibold text-blue-700" onClick={() => setMenuOpen(false)}>
                Dashboard
              </Link>
              <button type="button" onClick={handleLogout} className="text-left text-red-600">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link href="/login" onClick={() => setMenuOpen(false)}>
                Login
              </Link>
              <Link href="/register" className="font-semibold text-blue-700" onClick={() => setMenuOpen(false)}>
                Register
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}
