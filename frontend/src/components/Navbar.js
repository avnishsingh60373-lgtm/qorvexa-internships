'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { apiFetch } from '../lib/api';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/internships', label: 'Internships' },
  { href: '/vault', label: 'Vault' },
  { href: '/blog', label: 'Blog' },
  { href: '/how-it-works', label: 'How It Works' },
  { href: '/verify', label: 'Verify Certificate' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
  { href: '/faq', label: 'FAQ' },
];

let cachedPublicMenuOpen = false;

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [menuOpen, setMenuOpen] = useState(cachedPublicMenuOpen);
  const [showMobileBar, setShowMobileBar] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const sidebarRef = useRef(null);
  const toggleBtnRef = useRef(null);
  const hoverTimerRef = useRef(null);
  const pinnedOpenRef = useRef(cachedPublicMenuOpen);

  useEffect(() => {
    try {
      document.documentElement.classList.remove('dark', 'qrx-tinted');
      ['--qrx-bg', '--qrx-surface', '--qrx-surface-alt', '--qrx-border', '--qrx-text', '--qrx-muted'].forEach((k) =>
        document.documentElement.style.removeProperty(k)
      );
      localStorage.removeItem('qorvexa_theme_level');
      localStorage.removeItem('qorvexa_theme');
    } catch {
      // ignore storage errors
    }
  }, []);

  function updateMenuOpen(val) {
    setMenuOpen((prev) => {
      const next = typeof val === 'function' ? val(prev) : val;
      cachedPublicMenuOpen = next;
      return next;
    });
  }

  function handleHoverOpen() {
    if (typeof window !== 'undefined' && !window.matchMedia('(hover: hover)').matches) return;
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    updateMenuOpen(true);
  }

  function handleHoverLeave() {
    if (typeof window !== 'undefined' && !window.matchMedia('(hover: hover)').matches) return;
    if (pinnedOpenRef.current) return;
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = setTimeout(() => {
      if (!pinnedOpenRef.current) updateMenuOpen(false);
    }, 450);
  }

  const isAdminRoute = pathname?.startsWith('/admin');

  useEffect(() => {
    function onScroll() {
      setShowMobileBar(window.scrollY > 40);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (isAdminRoute) return;
    apiFetch('/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => setUser(null));
    apiFetch('/public/settings')
      .then((s) => {
        if (s?.announcementEnabled && s?.announcementText) {
          setAnnouncement(s.announcementText);
        } else {
          setAnnouncement('');
        }
      })
      .catch(() => {});
  }, [isAdminRoute]);

  useEffect(() => {
    function onScroll() {
      setShowMobileBar(window.scrollY > 40);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutsideClick(e) {
      if (
        sidebarRef.current &&
        !sidebarRef.current.contains(e.target) &&
        toggleBtnRef.current &&
        !toggleBtnRef.current.contains(e.target)
      ) {
        pinnedOpenRef.current = false;
        updateMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [menuOpen]);

  async function handleLogout() {
    await apiFetch('/auth/logout', { method: 'POST' });
    setUser(null);
    router.push('/');
  }

  if (isAdminRoute) {
    return null;
  }

  return (
    <>
      <header className="bg-[#0a1526]/95 backdrop-blur-md border-b border-white/10 fixed top-0 left-0 right-0 z-40 shadow-lg text-white">
        <div className="w-full px-3 sm:px-4 h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Far Left Corner: 3-line Menu Button + Brand */}
          <div
            className="flex items-center gap-2 sm:gap-3 min-w-0 h-full"
            onMouseEnter={handleHoverOpen}
            onMouseLeave={handleHoverLeave}
          >
            <button
              ref={toggleBtnRef}
              type="button"
              onClick={() => {
                updateMenuOpen((v) => {
                  const next = !v;
                  pinnedOpenRef.current = next;
                  return next;
                });
              }}
              aria-label="Toggle Navigation Menu"
              className="shrink-0 inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-white/20 bg-white/10 text-white hover:bg-[#f05a40] hover:border-[#f05a40] cursor-pointer"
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

            <Link href="/" className="font-bold text-[15px] sm:text-lg text-white tracking-tight flex items-center gap-2 whitespace-nowrap truncate">
              <span className="shrink-0 inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-br from-[#f05a40] to-[#d9482e] text-white text-xs sm:text-sm font-extrabold shadow-sm">
                Q
              </span>
              <span className="truncate">Qorvexa</span>
            </Link>
          </div>

          {/* Center Floating Glass Nav Pill (Desktop) */}
          <nav className="hidden lg:flex items-center gap-1 qrx-glass-pill rounded-full px-2 py-1 text-xs">
            {NAV_LINKS.slice(0, 5).map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-1.5 rounded-full font-medium transition ${
                    active ? 'bg-white/15 text-white' : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {item.href === '/vault' && user ? `Vault (${user.coins || 0})` : item.label}
                </Link>
              );
            })}
          </nav>

          {/* Far Right Corner: Auth / Dashboard Quick Actions */}
          <div className="shrink-0 flex items-center gap-1.5 sm:gap-2.5 text-xs sm:text-sm">
            {user ? (
              <>
                <Link
                  href="/dashboard"
                  className="qrx-btn-coral px-3 sm:px-4 py-1.5 sm:py-2 rounded-full font-semibold"
                >
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-slate-300 hover:text-white px-2 sm:px-2.5 py-1.5 rounded-full hover:bg-white/10 cursor-pointer font-medium"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-slate-200 hover:text-white px-2.5 sm:px-3 py-1.5 rounded-full hover:bg-white/10 font-medium"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="qrx-btn-coral px-3 sm:px-4 py-1.5 sm:py-2 rounded-full font-semibold"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Spacer for fixed top header */}
      <div className={announcement ? 'h-[98px]' : 'h-16'} />

      {announcement && (
        <div className="fixed top-16 left-0 right-0 z-30 bg-gradient-to-r from-cyan-700 via-teal-600 to-cyan-700 text-white text-xs font-medium text-center py-1.5 px-4 shadow-xs">
          📢 {announcement}
        </div>
      )}

      {/* Persistent Left Corner Sidebar (stays open across page changes; click outside to close) */}
      {menuOpen && (
        <aside
          ref={sidebarRef}
          onMouseEnter={handleHoverOpen}
          onMouseLeave={handleHoverLeave}
          className="fixed top-16 left-0 bottom-0 w-64 bg-[#0a1526] border-r border-white/10 text-slate-200 shadow-2xl p-4 flex flex-col justify-between z-50 overflow-y-auto qrx-slide-left"
        >
          <div>
            <nav className="flex flex-col gap-1.5 text-sm pt-1">
              {NAV_LINKS.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={true}
                    className={`px-3.5 py-2.5 rounded-xl font-medium ${
                      active
                        ? 'bg-[#f05a40] text-white font-semibold shadow-md'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {item.href === '/vault' && user ? `Vault (${user.coins || 0} Coins)` : item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="pt-4 border-t border-cyan-100 flex flex-col gap-2 text-sm">
            {user ? (
              <>
                <Link
                  href="/dashboard"
                  prefetch={true}
                  className="bg-cyan-600 text-white text-center py-2.5 rounded-lg font-medium hover:bg-cyan-700 shadow-sm"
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
                  prefetch={true}
                  className="border border-cyan-300 bg-white text-center py-2 rounded-lg font-medium text-cyan-900 hover:bg-cyan-50"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  prefetch={true}
                  className="bg-cyan-600 text-white text-center py-2 rounded-lg font-medium hover:bg-cyan-700 shadow-sm"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </aside>
      )}

      {/* Fixed Mobile Bottom Bar (appears when user scrolls) */}
      <nav
        aria-label="Mobile Quick Navigation"
        className={`md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 backdrop-blur border-t border-cyan-200 shadow-[0_-4px_12px_rgba(14,116,144,0.08)] grid grid-cols-4 items-center px-1 text-[11px] font-semibold transition-transform duration-200 ${
          showMobileBar ? 'translate-y-0' : 'translate-y-full pointer-events-none'
        }`}
      >
        {[
          { href: '/', label: 'Home' },
          { href: '/internships', label: 'Internships' },
          { href: '/verify', label: 'Verify' },
          { href: user ? '/dashboard' : '/login', label: user ? 'Dashboard' : 'Login' },
        ].map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex flex-col items-center justify-center py-1.5 rounded-lg mx-0.5 ${
                active ? 'bg-cyan-600 text-white shadow-xs' : 'text-cyan-900 hover:bg-cyan-50'
              }`}
            >
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
