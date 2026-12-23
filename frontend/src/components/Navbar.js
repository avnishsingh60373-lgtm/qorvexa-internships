'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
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

let cachedPublicMenuOpen = false;

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [menuOpen, setMenuOpen] = useState(cachedPublicMenuOpen);
  const [showMobileBar, setShowMobileBar] = useState(false);
  const [themeLevel, setThemeLevel] = useState(0);
  const [announcement, setAnnouncement] = useState('');
  const sidebarRef = useRef(null);
  const toggleBtnRef = useRef(null);
  const hoverTimerRef = useRef(null);
  const pinnedOpenRef = useRef(cachedPublicMenuOpen);

  function lerp(a, b, t) {
    return Math.round(a + (b - a) * t);
  }

  function lerpRgb(c1, c2, t) {
    return `rgb(${lerp(c1[0], c2[0], t)}, ${lerp(c1[1], c2[1], t)}, ${lerp(c1[2], c2[2], t)})`;
  }

  function applyThemeLevel(lvl) {
    const level = Math.max(0, Math.min(100, Number(lvl) || 0));
    const root = document.documentElement;
    if (level === 0) {
      root.classList.remove('dark', 'qrx-tinted');
      ['--qrx-bg', '--qrx-surface', '--qrx-surface-alt', '--qrx-border', '--qrx-text', '--qrx-muted'].forEach((k) =>
        root.style.removeProperty(k)
      );
      return;
    }

    if (level < 50) {
      const t = level / 49;
      root.classList.remove('dark');
      root.classList.add('qrx-tinted');
      root.style.setProperty('--qrx-bg', lerpRgb([242, 252, 253], [205, 228, 234], t));
      root.style.setProperty('--qrx-surface', lerpRgb([255, 255, 255], [223, 239, 243], t));
      root.style.setProperty('--qrx-surface-alt', lerpRgb([236, 254, 255], [206, 229, 236], t));
      root.style.setProperty('--qrx-border', lerpRgb([207, 250, 254], [157, 200, 211], t));
      root.style.setProperty('--qrx-text', '#0e2a33');
      root.style.setProperty('--qrx-muted', '#475569');
    } else {
      const t = (level - 50) / 50;
      root.classList.remove('qrx-tinted');
      root.classList.add('dark');
      root.style.setProperty('--qrx-bg', lerpRgb([27, 53, 64], [6, 19, 24], t));
      root.style.setProperty('--qrx-surface', lerpRgb([36, 68, 82], [15, 36, 44], t));
      root.style.setProperty('--qrx-surface-alt', lerpRgb([44, 80, 96], [19, 45, 55], t));
      root.style.setProperty('--qrx-border', lerpRgb([55, 96, 114], [30, 66, 79], t));
      root.style.setProperty('--qrx-text', '#e2e8f0');
      root.style.setProperty('--qrx-muted', lerpRgb([203, 213, 225], [148, 163, 184], t));
    }
  }

  useEffect(() => {
    try {
      const savedLvl = localStorage.getItem('qorvexa_theme_level');
      const legacy = localStorage.getItem('qorvexa_theme');
      const initial = savedLvl !== null ? Number(savedLvl) : legacy === 'dark' ? 100 : 0;
      setThemeLevel(initial);
      applyThemeLevel(initial);
    } catch {
      // ignore storage errors
    }
  }, []);

  function updateThemeLevel(nextLevel) {
    const clamped = Math.max(0, Math.min(100, Number(nextLevel) || 0));
    setThemeLevel(clamped);
    applyThemeLevel(clamped);
    try {
      localStorage.setItem('qorvexa_theme_level', String(clamped));
    } catch {
      // ignore
    }
  }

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
      <header
        className={`backdrop-blur border-b fixed top-0 left-0 right-0 z-40 shadow-sm ${
          themeLevel >= 50
            ? 'bg-[#0f242c]/95 border-[#1e424f] text-slate-100'
            : 'bg-white/95 border-cyan-200'
        }`}
        style={themeLevel > 0 ? { backgroundColor: 'var(--qrx-surface)', borderColor: 'var(--qrx-border)' } : undefined}
      >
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
              className="shrink-0 inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-lg border border-cyan-300 bg-cyan-50 text-cyan-800 hover:bg-cyan-100 cursor-pointer"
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

            <Link href="/" className="font-bold text-[15px] sm:text-lg text-[#0e2a33] tracking-tight flex items-center gap-2 whitespace-nowrap truncate">
              <span className="shrink-0 inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-md bg-gradient-to-br from-cyan-600 to-teal-500 text-white text-xs sm:text-sm font-extrabold shadow-sm">
                Q
              </span>
              <span className="truncate">Qorvexa Internships</span>
            </Link>
          </div>

          {/* Far Right Corner: Auth / Dashboard Quick Actions */}
          <div className="shrink-0 flex items-center gap-1.5 sm:gap-2.5 text-xs sm:text-sm">
            {user ? (
              <>
                <Link
                  href="/dashboard"
                  className="bg-cyan-600 text-white px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg font-medium hover:bg-cyan-700 shadow-sm"
                >
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-slate-600 hover:text-red-600 px-2 sm:px-2.5 py-1.5 rounded-lg hover:bg-red-50 cursor-pointer font-medium"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-cyan-800 hover:text-cyan-950 px-2.5 sm:px-3 py-1.5 rounded-lg hover:bg-cyan-50 font-medium"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="bg-cyan-600 text-white px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg font-medium hover:bg-cyan-700 shadow-sm"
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
          className={`fixed top-16 left-0 bottom-0 w-64 border-r shadow-xl p-4 flex flex-col justify-between z-50 overflow-y-auto ${
            themeLevel >= 50
              ? 'bg-[#0f242c] border-[#1e424f] text-slate-100'
              : 'bg-white border-cyan-200 text-slate-700'
          }`}
          style={themeLevel > 0 ? { backgroundColor: 'var(--qrx-surface)', borderColor: 'var(--qrx-border)' } : undefined}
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
                    className={`px-3.5 py-2.5 rounded-lg font-medium ${
                      active
                        ? 'bg-cyan-600 text-white font-semibold shadow-sm'
                        : 'text-slate-700 hover:bg-cyan-100/70 hover:text-cyan-950'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="pt-4 border-t border-cyan-100 flex flex-col gap-2.5 text-sm">
            <div className="px-3 py-2.5 rounded-lg border border-cyan-200 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Eye Comfort</span>
                <span className="px-2 py-0.5 rounded bg-cyan-600 text-white text-[10px]">
                  {themeLevel === 0
                    ? 'Light'
                    : themeLevel < 50
                      ? `Soft ${themeLevel}%`
                      : themeLevel < 80
                        ? `Dim ${themeLevel}%`
                        : `Dark ${themeLevel}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={themeLevel}
                onChange={(e) => updateThemeLevel(e.target.value)}
                aria-label="Adjust screen brightness and theme comfort"
                className="w-full accent-cyan-600 cursor-pointer"
              />
            </div>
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
