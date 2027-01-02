'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { apiFetch } from '../lib/api';
import { getPublicSettingsCached } from '../lib/settingsCache';

const NAV_LINKS = [
  { href: '/', label: 'Home', icon: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z' },
  { href: '/internships', label: 'Internships', icon: 'M4 7h16v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Zm4-3h8v3H8V4Z' },
  { href: '/vault', label: 'Vault', icon: 'M12 3 4 7v6c0 4.5 3.4 7.8 8 9 4.6-1.2 8-4.5 8-9V7l-8-4Z' },
  { href: '/leaderboard', label: 'Leaderboard', icon: 'M8 21h8m-4-4v4m-5-11H5a2 2 0 0 1-2-2V5h4m10 5h2a2 2 0 0 0 2-2V5h-4M7 5h10v5a5 5 0 0 1-10 0V5Z' },
  { href: '/blog', label: 'Blog', icon: 'M4 5h16M4 10h16M4 15h10M4 20h7' },
  { href: '/how-it-works', label: 'How It Works', icon: 'M12 8v4l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z' },
  { href: '/verify', label: 'Verify Cert', icon: 'm9 12 2 2 4-4m6 2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z' },
  { href: '/about', label: 'About', icon: 'M12 16v-4m0-4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z' },
  { href: '/contact', label: 'Contact', icon: 'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Zm0 0 9 6 9-6' },
  { href: '/faq', label: 'FAQ', icon: 'M9 9a3 3 0 1 1 5.2 2c-.7.7-1.2 1.1-1.2 2v.5M12 17h.01' },
];

let cachedPublicMenuOpen = false;

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [menuOpen, setMenuOpen] = useState(cachedPublicMenuOpen);
  const [showMobileBar, setShowMobileBar] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [festivalBanner, setFestivalBanner] = useState('');
  const [totalTracks, setTotalTracks] = useState(0);
  const sidebarRef = useRef(null);
  const toggleBtnRef = useRef(null);
  const hoverTimerRef = useRef(null);
  const pinnedOpenRef = useRef(cachedPublicMenuOpen);
  const showMobileBarRef = useRef(false);
  const navPillRef = useRef(null);
  const navLinkRefs = useRef([]);
  const [pillStyle, setPillStyle] = useState({ left: 0, width: 0, ready: false });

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
      const next = window.scrollY > 40;
      if (showMobileBarRef.current !== next) {
        showMobileBarRef.current = next;
        setShowMobileBar(next);
      }
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (isAdminRoute) return;
    let active = true;
    const refreshAuth = () => {
      apiFetch('/auth/me')
        .then((d) => {
          if (active) setUser(d.user || null);
        })
        .catch(() => {
          if (active) setUser(null);
        });
    };
    refreshAuth();
    window.addEventListener('qorvexa-auth-changed', refreshAuth);
    return () => {
      active = false;
      window.removeEventListener('qorvexa-auth-changed', refreshAuth);
    };
  }, [isAdminRoute]);

  useEffect(() => {
    if (isAdminRoute) return;
    getPublicSettingsCached()
      .then((s) => {
        if (s?.announcementEnabled && s?.announcementText) {
          setAnnouncement(s.announcementText);
        } else {
          setAnnouncement('');
        }
        if (s?.festivalDiscount?.active) {
          const fd = s.festivalDiscount;
          setFestivalBanner(
            `${fd.festivalName}: ${fd.label} on all internships — Rs ${fd.finalFee} (was Rs ${fd.baseFee})!`
          );
        } else {
          setFestivalBanner('');
        }
        if (typeof s?.totalInternships === 'number') {
          setTotalTracks(s.totalInternships);
        }
      })
      .catch(() => {});
  }, [isAdminRoute]);

  useEffect(() => {
    if (isAdminRoute) return;
    const activeIdx = NAV_LINKS.slice(0, 5).findIndex((item) => item.href === pathname);
    const el = activeIdx >= 0 ? navLinkRefs.current[activeIdx] : null;
    if (el && navPillRef.current) {
      setPillStyle({
        left: el.offsetLeft,
        width: el.offsetWidth,
        ready: true,
      });
    } else {
      setPillStyle((prev) => (prev.ready ? { ...prev, ready: false } : prev));
    }
  }, [pathname, user, isAdminRoute]);

  useEffect(() => {
    if (!menuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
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
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        pinnedOpenRef.current = false;
        updateMenuOpen(false);
        toggleBtnRef.current?.focus();
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  async function handleLogout() {
    await apiFetch('/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
    pinnedOpenRef.current = false;
    updateMenuOpen(false);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('qorvexa-auth-changed'));
    }
    router.push('/');
  }

  if (isAdminRoute) {
    return null;
  }

  return (
    <>
      <header className="bg-[#0a1526]/95 sm:backdrop-blur-xl border-b border-white/10 fixed top-0 left-0 right-0 z-40 shadow-[0_10px_30px_-10px_rgba(7,16,31,0.7)] text-white">
        <div className="w-full px-2.5 sm:px-4 h-16 flex items-center justify-between gap-1.5 sm:gap-4">
          {/* Far Left Corner: Menu Button + Brand */}
          <div
            className="flex items-center gap-1.5 sm:gap-3 min-w-0 shrink-0"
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
              aria-expanded={menuOpen}
              aria-controls="qrx-side-drawer"
              className="shrink-0 inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white text-[#0a1526] hover:bg-[#f05a40] hover:text-white cursor-pointer shadow-md"
            >
              {menuOpen ? (
                <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>

            <Link href="/" aria-label="Qorvexa home" className="font-extrabold text-[15px] sm:text-xl text-white tracking-tight flex items-center gap-0.5 whitespace-nowrap">
              <span aria-hidden="true" className="shrink-0 inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-gradient-to-br from-[#ff6b4a] via-[#f05a40] to-[#e11d48] text-white text-sm sm:text-base font-extrabold shadow-md">
                Q
              </span>
              <span aria-hidden="true" className="inline leading-none">orvexa</span>
            </Link>
          </div>

          {/* Center Floating Nav Pill with Gliding Tap Pill (Desktop) */}
          <nav
            ref={navPillRef}
            aria-label="Primary Navigation"
            className="hidden lg:flex relative items-center gap-1 rounded-full bg-white/95 px-1.5 py-1 text-xs shadow-md"
          >
            {pillStyle.ready && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1 bottom-1 rounded-full bg-gradient-to-r from-[#ff6b4a] via-[#f05a40] to-[#e11d48] shadow-md transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ left: pillStyle.left, width: pillStyle.width }}
              />
            )}
            {NAV_LINKS.slice(0, 5).map((item, idx) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  ref={(el) => {
                    navLinkRefs.current[idx] = el;
                  }}
                  className={`relative z-10 px-3.5 py-1.5 rounded-full font-bold whitespace-nowrap flex items-center gap-1.5 transition-colors duration-200 ${
                    active
                      ? 'text-white'
                      : 'text-[#0a1526] hover:text-[#c93f26]'
                  }`}
                >
                  {active && <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-white" />}
                  <span>{item.href === '/vault' && user ? `Vault (${user.coins || 0})` : item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Far Right Corner: Luxe Auth / Dashboard Quick Actions */}
          <div className="shrink-0 flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-sm">
            {user ? (
              <>
                <Link
                  href="/dashboard"
                  className="hidden sm:inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/15 px-2.5 py-1 text-white font-semibold max-w-[160px] transition"
                  title={user.email || user.name}
                >
                  <span className="shrink-0 w-6 h-6 rounded-full bg-gradient-to-br from-[#ff6b4a] to-[#e11d48] text-white text-[11px] font-extrabold inline-flex items-center justify-center">
                    {(user.name || 'S')[0].toUpperCase()}
                  </span>
                  <span className="truncate text-xs">{(user.name || 'Student').split(' ')[0]}</span>
                </Link>
                <Link
                  href="/dashboard"
                  className="qrx-btn-coral-luxe px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full font-bold whitespace-nowrap inline-flex items-center gap-1.5"
                >
                  <span>Dashboard</span>
                  <span className="hidden sm:inline">→</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="bg-gradient-to-r from-[#ff2a2a] via-[#ff003c] to-[#e11d48] text-white px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-full cursor-pointer font-bold whitespace-nowrap shadow-[0_6px_20px_-4px_rgba(255,0,60,0.75)] hover:brightness-110 hover:-translate-y-0.5 transition"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="qrx-btn-ghost-luxe px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full font-semibold whitespace-nowrap"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="qrx-btn-coral-luxe px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full font-bold whitespace-nowrap inline-flex items-center gap-1"
                >
                  <span>Register</span>
                  <span>↗</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Spacer for fixed top header */}
      <div className={announcement || festivalBanner ? 'h-[98px]' : 'h-16'} />

      {(festivalBanner || announcement) && (
        <div
          className={`fixed top-16 left-0 right-0 z-30 text-white text-xs font-bold text-center py-1.5 px-4 shadow-sm ${
            festivalBanner
              ? 'bg-gradient-to-r from-[#9d174d] via-[#e11d48] to-[#f05a40]'
              : 'bg-gradient-to-r from-[#0e7490] via-[#06b6d4] to-[#0e7490]'
          }`}
        >
          {festivalBanner ? `🎉 ${festivalBanner}` : `📢 ${announcement}`}
        </div>
      )}

      {/* Persistent Left Corner Sidebar */}
      {menuOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => {
              pinnedOpenRef.current = false;
              updateMenuOpen(false);
            }}
            className="fixed top-16 left-0 right-0 bottom-0 bg-slate-900/15 backdrop-blur-[2px] z-40"
          />
          <aside
            id="qrx-side-drawer"
            aria-label="Site Navigation Drawer"
            ref={sidebarRef}
            onMouseEnter={handleHoverOpen}
            onMouseLeave={handleHoverLeave}
            className="fixed top-16 left-0 bottom-0 w-72 bg-white/80 backdrop-blur-xl border-r border-slate-200/80 text-[#0a1526] shadow-2xl p-4 flex flex-col justify-between z-50 overflow-y-auto overscroll-contain qrx-slide-left"
          >
          <div className="space-y-4">
            {/* Sidebar User Card */}
            <div className="rounded-2xl bg-white/85 backdrop-blur-md p-3.5 flex items-center gap-3 shadow-sm">
              <span className="shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br from-[#ff6b4a] to-[#e11d48] text-white font-extrabold text-sm flex items-center justify-center shadow-md">
                {user?.name ? user.name[0].toUpperCase() : 'Q'}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-[#000000] truncate">
                  {user ? user.name : 'Welcome to Qorvexa'}
                </p>
                <p className="text-[11px] font-semibold text-[#0f172a] truncate">
                  {user
                    ? `${user.coins || 0} coins • ${user.loginStreak || 0}d streak`
                    : totalTracks > 0
                    ? `${totalTracks} Live Project Internships`
                    : 'Project-Based Internships'}
                </p>
              </div>
            </div>

            <nav aria-label="Full Navigation" className="flex flex-col gap-2 text-sm">
              {NAV_LINKS.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    prefetch={true}
                    className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl font-extrabold transition-all shadow-sm ${
                      active
                        ? 'bg-gradient-to-r from-[#ff6b4a] via-[#f05a40] to-[#e11d48] text-white shadow-lg'
                        : 'bg-white/90 text-[#000000] hover:bg-orange-100 hover:text-[#000000]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-lg ${
                        active
                          ? 'bg-white/25 text-white'
                          : 'bg-slate-200/80 text-[#000000] group-hover:bg-white group-hover:text-[#000000]'
                      }`}
                    >
                      <svg aria-hidden="true" className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                        <path d={item.icon} />
                      </svg>
                    </span>
                    <span className="truncate">
                      {item.href === '/vault' && user ? `Vault (${user.coins || 0} Coins)` : item.label}
                    </span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="pt-4 mt-4 border-t border-slate-300/70 flex flex-col gap-2 text-sm">
            {user ? (
              <>
                <Link
                  href="/dashboard"
                  prefetch={true}
                  className="qrx-btn-coral-luxe text-center py-2.5 rounded-xl font-bold"
                >
                  Student Dashboard →
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="bg-gradient-to-r from-[#ff2a2a] via-[#ff003c] to-[#e11d48] text-white text-center py-2.5 rounded-xl font-bold cursor-pointer shadow-[0_6px_20px_-4px_rgba(255,0,60,0.75)] hover:brightness-110 transition"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  prefetch={true}
                  className="bg-white border-2 border-[#0a1526] text-[#0a1526] hover:bg-[#0a1526] hover:text-white text-center py-2.5 rounded-xl font-extrabold shadow-sm transition"
                >
                  Student Login
                </Link>
                <Link
                  href="/register"
                  prefetch={true}
                  className="qrx-btn-coral-luxe text-center py-2.5 rounded-xl font-bold"
                >
                  ✨ Register Free
                </Link>
              </>
            )}
          </div>
          </aside>
        </>
      )}

      {/* Floating Luxe Mobile Bottom Dock */}
      <nav
        aria-label="Mobile Quick Navigation"
        className={`md:hidden fixed bottom-[max(0.5rem,env(safe-area-inset-bottom))] sm:bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-4 right-4 sm:left-3 sm:right-3 z-40 h-12 sm:h-16 rounded-xl sm:rounded-2xl bg-[#0a1526]/95 sm:backdrop-blur-xl shadow-[0_14px_38px_rgba(7,16,31,0.65)] grid grid-cols-4 items-center gap-1 px-1 sm:px-1.5 text-[9.5px] sm:text-[11px] leading-none font-bold transition-all duration-300 ${
          showMobileBar ? 'translate-y-0 opacity-100' : 'translate-y-24 opacity-0 pointer-events-none'
        }`}
      >
        {[
          { href: '/', label: 'Home', icon: NAV_LINKS[0].icon },
          { href: '/internships', label: 'Tracks', icon: NAV_LINKS[1].icon },
          { href: '/verify', label: 'Verify', icon: NAV_LINKS[6].icon },
          { href: user ? '/dashboard' : '/login', label: user ? 'Dashboard' : 'Login', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0' },
        ].map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 py-1 sm:py-1.5 rounded-lg sm:rounded-xl transition-all ${
                active
                  ? 'bg-gradient-to-r from-[#ff6b4a] via-[#f05a40] to-[#e11d48] text-white shadow-lg sm:-translate-y-0.5'
                  : 'bg-white text-[#0a1526] hover:bg-orange-50 hover:text-[#c93f26]'
              }`}
            >
              <svg aria-hidden="true" className="w-3.5 h-3.5 sm:w-4 sm:h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d={tab.icon} />
              </svg>
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
