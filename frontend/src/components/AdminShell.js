'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { apiFetch } from '../lib/api';
import { BounceLoader } from './MotionPrimitives';

const ADMIN_GROUPS = [
  {
    title: 'Overview',
    links: [
      { href: '/admin', label: 'Dashboard', icon: 'M3 12h7V3H3v9Zm11 9h7V12h-7v9Zm0-13h7V3h-7v5ZM3 21h7v-5H3v5Z' },
      { href: '/admin/students', label: 'Students', icon: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2m8-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm14 10v-2a4 4 0 0 0-3-3.87' },
    ],
  },
  {
    title: 'Operations',
    links: [
      { href: '/admin/submissions', label: 'Student Enrollments', badgeKey: 'pendingSubmissions', icon: 'M9 12l2 2 4-4m6 2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z' },
      { href: '/admin/payments', label: 'Payments', badgeKey: 'pendingPayments', icon: 'M3 7h18v10H3V7Zm0 4h18M7 15h3' },
      { href: '/admin/certificates', label: 'Certificates', icon: 'M12 15l-3.5 2 1-4L6 10l4-.5L12 6l2 3.5 4 .5-3.5 3 1 4Z' },
      { href: '/admin/free-certificate', label: 'Free Certificate', icon: 'M12 5v14m-7-7h14' },
      { href: '/admin/messages', label: 'Contact Inbox', badgeKey: 'pendingMessages', icon: 'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Zm0 0 9 6 9-6' },
    ],
  },
  {
    title: 'Content & Growth',
    links: [
      { href: '/admin/internships', label: 'Internships', icon: 'M4 7h16v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Zm4-3h8v3H8V4Z' },
      { href: '/admin/discounts', label: 'Festival Discounts', icon: 'M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82ZM7 7h.01' },
      { href: '/admin/blogs', label: 'Blog Posts', icon: 'M4 5h16M4 10h16M4 15h10M4 20h7' },
      { href: '/admin/testimonials', label: 'Testimonials', icon: 'M7 8h10M7 12h6m-7 8 4-4h8a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2Z' },
      { href: '/admin/poster', label: 'QR Poster', icon: 'M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 4h2m2-4h2v6h-6v-2' },
    ],
  },
  {
    title: 'System & Security',
    links: [
      { href: '/admin/settings', label: 'Settings', icon: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 1-.1 1l2 1.5-2 3.5-2.4-.9a7.4 7.4 0 0 1-1.7 1l-.3 2.5h-4l-.3-2.5a7.4 7.4 0 0 1-1.7-1l-2.4.9-2-3.5 2-1.5a7.4 7.4 0 0 1 0-2l-2-1.5 2-3.5 2.4.9a7.4 7.4 0 0 1 1.7-1l.3-2.5h4l.3 2.5a7.4 7.4 0 0 1 1.7 1l2.4-.9 2 3.5-2 1.5Z' },
      { href: '/admin/email-logs', label: 'Email Logs', icon: 'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Zm0 0 9 6 9-6' },
      { href: '/admin/audit-logs', label: 'Audit Logs', icon: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' },
    ],
  },
];

let cachedAdmin = null;
let cachedCounts = { pendingSubmissions: 0, pendingPayments: 0, pendingMessages: 0 };
let cachedMenuOpen = false;

export default function AdminShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [admin, setAdmin] = useState(cachedAdmin);
  const [counts, setCounts] = useState(cachedCounts);
  const [loading, setLoading] = useState(!cachedAdmin);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(cachedMenuOpen);
  const [globalQuery, setGlobalQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const sidebarRef = useRef(null);
  const toggleBtnRef = useRef(null);
  const hoverTimerRef = useRef(null);

  useEffect(() => {
    const q = globalQuery.trim();
    if (q.length < 2) {
      setSearchResults(null);
      return undefined;
    }
    const timer = setTimeout(() => {
      apiFetch(`/admin/search?q=${encodeURIComponent(q)}`)
        .then((res) => setSearchResults(res))
        .catch(() => setSearchResults(null));
    }, 250);
    return () => clearTimeout(timer);
  }, [globalQuery]);

  function updateMenuOpen(val) {
    setMenuOpen((prev) => {
      const next = typeof val === 'function' ? val(prev) : val;
      cachedMenuOpen = next;
      return next;
    });
  }

  function handleHoverOpen() {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    updateMenuOpen(true);
  }

  function handleHoverLeave() {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = setTimeout(() => updateMenuOpen(false), 180);
  }

  useEffect(() => {
    apiFetch('/admin/me')
      .then((d) => {
        cachedAdmin = d.admin;
        if (d.counts) {
          cachedCounts = d.counts;
          setCounts(d.counts);
        }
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
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function handleOutsideClick(e) {
      if (
        sidebarRef.current &&
        !sidebarRef.current.contains(e.target) &&
        toggleBtnRef.current &&
        !toggleBtnRef.current.contains(e.target)
      ) {
        updateMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [menuOpen]);

  async function handleLogout() {
    cachedAdmin = null;
    await apiFetch('/admin/logout', { method: 'POST' });
    router.push('/admin/login');
  }

  async function handleLogoutAll() {
    cachedAdmin = null;
    await apiFetch('/admin/logout-all', { method: 'POST' });
    router.push('/admin/login');
  }

  if (loading) {
    return (
      <div className="min-h-[calc(100dvh-8rem)] flex items-center justify-center px-4">
        <BounceLoader label="Checking admin session..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-800 p-6 rounded-2xl max-w-lg mx-auto my-8">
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
    <>
      {/* Fixed Luxe Dark Top Bar */}
      <header className="fixed top-0 left-0 right-0 z-40 h-16 bg-[#0a1526]/95 backdrop-blur-xl border-b border-white/10 px-3 sm:px-4 flex items-center justify-between gap-3 shadow-[0_10px_30px_-10px_rgba(7,16,31,0.75)] text-white">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            ref={toggleBtnRef}
            type="button"
            onClick={() => updateMenuOpen((v) => !v)}
            onMouseEnter={handleHoverOpen}
            onMouseLeave={handleHoverLeave}
            aria-label="Toggle Admin Menu"
            className="shrink-0 inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white text-[#0a1526] hover:bg-cyan-500 hover:text-white cursor-pointer shadow-md"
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
          <Link href="/admin" className="font-extrabold text-[15px] sm:text-lg text-white tracking-tight flex items-center gap-2.5 whitespace-nowrap">
            <span className="shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-500 to-teal-600 text-white text-sm font-extrabold shadow-md">
              {admin.role === 'co_admin' ? 'C' : 'A'}
            </span>
            <span className="truncate">{admin.role === 'co_admin' ? 'Qorvexa Co-Admin' : 'Qorvexa Admin'}</span>
          </Link>
        </div>

        {/* Frosted Dark Search Bar */}
        <div className="relative hidden md:block w-80">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </span>
          <input
            type="search"
            value={globalQuery}
            onChange={(e) => setGlobalQuery(e.target.value)}
            placeholder="Search students, QRX certs, UTR..."
            className="w-full rounded-full border border-white/15 bg-white/[0.08] pl-9 pr-4 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-cyan-400 focus:bg-white/[0.12]"
          />
          {searchResults && (
            <div className="absolute top-10 left-0 right-0 bg-white border border-slate-200 rounded-2xl shadow-2xl p-3 space-y-2 text-xs text-slate-800 z-50 max-h-80 overflow-y-auto">
              {searchResults.students?.length > 0 && (
                <div>
                  <p className="font-bold text-cyan-800 uppercase text-[10px]">Students</p>
                  {searchResults.students.map((s) => (
                    <Link key={s._id} href="/admin/students" onClick={() => setGlobalQuery('')} className="block py-1 hover:bg-cyan-50 rounded px-1.5">
                      {s.name} ({s.email})
                    </Link>
                  ))}
                </div>
              )}
              {searchResults.certificates?.length > 0 && (
                <div>
                  <p className="font-bold text-cyan-800 uppercase text-[10px]">Certificates</p>
                  {searchResults.certificates.map((c) => (
                    <Link key={c._id} href="/admin/certificates" onClick={() => setGlobalQuery('')} className="block py-1 hover:bg-cyan-50 rounded px-1.5 font-mono">
                      {c.certificateNumber} — {c.studentName}
                    </Link>
                  ))}
                </div>
              )}
              {searchResults.payments?.length > 0 && (
                <div>
                  <p className="font-bold text-cyan-800 uppercase text-[10px]">Payments</p>
                  {searchResults.payments.map((p) => (
                    <Link key={p._id} href="/admin/payments" onClick={() => setGlobalQuery('')} className="block py-1 hover:bg-cyan-50 rounded px-1.5">
                      {p.utr || p.razorpayPaymentId} • Rs {p.amount} ({p.status})
                    </Link>
                  ))}
                </div>
              )}
              {searchResults.internships?.length > 0 && (
                <div>
                  <p className="font-bold text-cyan-800 uppercase text-[10px]">Internships</p>
                  {searchResults.internships.map((i) => (
                    <Link key={i._id} href="/admin/internships" onClick={() => setGlobalQuery('')} className="block py-1 hover:bg-cyan-50 rounded px-1.5">
                      {i.title}
                    </Link>
                  ))}
                </div>
              )}
              {!searchResults.students?.length &&
                !searchResults.certificates?.length &&
                !searchResults.payments?.length &&
                !searchResults.internships?.length && (
                  <p className="text-slate-500">No matches found.</p>
                )}
            </div>
          )}
        </div>

        <div className="shrink-0 flex items-center gap-2 text-xs sm:text-sm">
          <Link
            href="/"
            className="qrx-btn-ghost-luxe px-3 sm:px-3.5 py-1.5 rounded-full font-bold text-white whitespace-nowrap"
          >
            Public Site ↗
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="bg-gradient-to-r from-[#ff2a2a] via-[#ff003c] to-[#e11d48] text-white px-3.5 py-1.5 rounded-full font-bold cursor-pointer whitespace-nowrap shadow-[0_6px_20px_-4px_rgba(255,0,60,0.75)] hover:brightness-110 hover:-translate-y-0.5 transition"
          >
            Logout
          </button>
        </div>
      </header>

      {/* Fixed Grouped Admin Sidebar */}
      {menuOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => updateMenuOpen(false)}
            className="fixed top-16 left-0 right-0 bottom-0 bg-slate-900/15 backdrop-blur-[2px] z-20"
          />
          <aside
            ref={sidebarRef}
            onMouseEnter={handleHoverOpen}
            onMouseLeave={handleHoverLeave}
            className="fixed top-16 left-0 bottom-0 w-72 bg-white/80 backdrop-blur-xl border-r border-slate-200/80 text-[#0a1526] shadow-2xl p-4 z-30 overflow-y-auto overscroll-contain flex flex-col justify-between qrx-slide-left"
          >
          <div className="space-y-4">
            {/* Admin Identity Card */}
            <div className="rounded-2xl bg-white/85 backdrop-blur-md p-3.5 flex items-center gap-3 shadow-sm qrx-adm-row-reveal-1">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-teal-600 text-white font-extrabold text-sm shadow-md qrx-cyan-orbit-3">
                {admin.role === 'co_admin' ? 'C' : 'A'}
              </span>
              <div className="min-w-0">
                <p className="font-extrabold text-sm text-[#000000] truncate">{admin.name}</p>
                <p className="text-[11px] text-[#0f172a] font-mono font-semibold truncate">{admin.userId}</p>
                <div className="flex flex-wrap items-center gap-1 mt-1">
                  <span className={`inline-flex items-center text-[10px] font-extrabold px-2 py-0.5 rounded-full ${admin.role === 'main' ? 'bg-amber-200 text-[#000000]' : 'bg-indigo-200 text-[#000000]'}`}>
                    {admin.role === 'main' ? 'Main Admin' : 'Co-Admin'}
                  </span>
                  <span className={`inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full ${admin.isEmailVerified ? 'bg-emerald-200 text-[#000000]' : 'bg-amber-200 text-[#000000]'}`}>
                    {admin.isEmailVerified ? '✓ 2FA' : '⚠ Unverified'}
                  </span>
                </div>
              </div>
            </div>

            <nav className="space-y-4 text-sm">
              {ADMIN_GROUPS.map((group) => (
                <div key={group.title} className="space-y-1.5">
                  <p className="px-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#0f172a]">
                    {group.title}
                  </p>
                  {group.links.map((item) => {
                    const active = pathname === item.href;
                    const badgeVal = item.badgeKey ? counts[item.badgeKey] || 0 : 0;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        prefetch={true}
                        className={`group px-3 py-2 rounded-xl font-extrabold flex items-center justify-between gap-2 transition-all shadow-sm ${
                          active
                            ? 'bg-gradient-to-r from-cyan-400 to-teal-400 text-[#000000] shadow-md'
                            : 'bg-white/90 text-[#000000] hover:bg-cyan-100 hover:text-[#000000]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-lg ${
                              active
                                ? 'bg-white/50 text-[#000000]'
                                : 'bg-slate-200/80 text-[#000000] group-hover:bg-white group-hover:text-[#000000]'
                            }`}
                          >
                            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                              <path d={item.icon} />
                            </svg>
                          </span>
                          <span className="truncate">{item.label}</span>
                        </span>
                        {badgeVal > 0 && (
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold qrx-adm-alert-pulse-2 ${
                              active ? 'bg-[#0a1526] text-white' : 'bg-[#f05a40] text-white'
                            }`}
                          >
                            {badgeVal}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>

          <div className="pt-4 mt-4 border-t border-slate-300/70">
            <button
              type="button"
              onClick={handleLogoutAll}
              className="w-full text-center px-3.5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#ff2a2a] via-[#ff003c] to-[#e11d48] shadow-[0_6px_20px_-4px_rgba(255,0,60,0.75)] hover:brightness-110 cursor-pointer transition"
            >
              Logout All Devices
            </button>
          </div>
          </aside>
        </>
      )}

      {/* Centered Admin Content */}
      <div className="max-w-5xl mx-auto pt-12">{children}</div>
    </>
  );
}
