'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { apiFetch } from '../lib/api';

const ADMIN_LINKS = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/students', label: 'Students' },
  { href: '/admin/internships', label: 'Internships' },
  { href: '/admin/blogs', label: 'Blog Posts' },
  { href: '/admin/submissions', label: 'Submissions & Phases', badgeKey: 'pendingSubmissions' },
  { href: '/admin/payments', label: 'Payments', badgeKey: 'pendingPayments' },
  { href: '/admin/certificates', label: 'Certificates' },
  { href: '/admin/free-certificate', label: 'Generate Free Certificate' },
  { href: '/admin/messages', label: 'Contact Inbox', badgeKey: 'pendingMessages' },
  { href: '/admin/poster', label: 'QR Poster' },
  { href: '/admin/settings', label: 'Settings' },
  { href: '/admin/audit-logs', label: 'Audit Logs' },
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
    return () => document.removeEventListener('mousedown', handleOutsideClick);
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
    <>
      {/* Fixed Top Bar flush to top-left & top-right corners */}
      <header className="fixed top-0 left-0 right-0 z-40 h-16 bg-[#0a1526]/95 backdrop-blur-md border-b border-white/10 px-3 sm:px-4 flex items-center justify-between gap-2 shadow-lg text-white">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            ref={toggleBtnRef}
            type="button"
            onClick={() => updateMenuOpen((v) => !v)}
            onMouseEnter={handleHoverOpen}
            onMouseLeave={handleHoverLeave}
            aria-label="Toggle Admin Menu"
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
          <span className="font-bold text-[15px] sm:text-lg text-white tracking-tight flex items-center gap-2 whitespace-nowrap truncate">
            <span className="shrink-0 inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-br from-[#f05a40] to-[#d9482e] text-white text-xs sm:text-sm font-extrabold shadow-sm">
              A
            </span>
            <span className="truncate">Qorvexa Admin</span>
          </span>
        </div>

        <div className="relative hidden md:block w-72">
          <input
            type="search"
            value={globalQuery}
            onChange={(e) => setGlobalQuery(e.target.value)}
            placeholder="Search students, QRX certs, UTR..."
            className="w-full border border-cyan-200 bg-cyan-50/50 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-cyan-500"
          />
          {searchResults && (
            <div className="absolute top-10 left-0 right-0 bg-white border border-cyan-200 rounded-xl shadow-xl p-3 space-y-2 text-xs z-50 max-h-80 overflow-y-auto">
              {searchResults.students?.length > 0 && (
                <div>
                  <p className="font-bold text-cyan-800 uppercase text-[10px]">Students</p>
                  {searchResults.students.map((s) => (
                    <Link key={s._id} href="/admin/students" onClick={() => setGlobalQuery('')} className="block py-1 hover:bg-cyan-50 rounded px-1">
                      {s.name} ({s.email})
                    </Link>
                  ))}
                </div>
              )}
              {searchResults.certificates?.length > 0 && (
                <div>
                  <p className="font-bold text-cyan-800 uppercase text-[10px]">Certificates</p>
                  {searchResults.certificates.map((c) => (
                    <Link key={c._id} href="/admin/certificates" onClick={() => setGlobalQuery('')} className="block py-1 hover:bg-cyan-50 rounded px-1 font-mono">
                      {c.certificateNumber} — {c.studentName}
                    </Link>
                  ))}
                </div>
              )}
              {searchResults.payments?.length > 0 && (
                <div>
                  <p className="font-bold text-cyan-800 uppercase text-[10px]">Payments</p>
                  {searchResults.payments.map((p) => (
                    <Link key={p._id} href="/admin/payments" onClick={() => setGlobalQuery('')} className="block py-1 hover:bg-cyan-50 rounded px-1">
                      {p.utr || p.razorpayPaymentId} • Rs {p.amount} ({p.status})
                    </Link>
                  ))}
                </div>
              )}
              {searchResults.internships?.length > 0 && (
                <div>
                  <p className="font-bold text-cyan-800 uppercase text-[10px]">Internships</p>
                  {searchResults.internships.map((i) => (
                    <Link key={i._id} href="/admin/internships" onClick={() => setGlobalQuery('')} className="block py-1 hover:bg-cyan-50 rounded px-1">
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

        <div className="shrink-0 flex items-center gap-1.5 sm:gap-3 text-xs sm:text-sm">
          <Link href="/" className="bg-cyan-50 border border-cyan-200 text-cyan-800 px-2.5 sm:px-3.5 py-1.5 rounded-lg hover:bg-cyan-100 font-medium whitespace-nowrap">
            Public Site →
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="bg-red-50 text-red-700 px-2.5 sm:px-3.5 py-1.5 rounded-lg hover:bg-red-100 font-medium cursor-pointer"
          >
            Logout
          </button>
        </div>
      </header>

      {/* Fixed Left Corner Sidebar */}
      {menuOpen && (
        <aside
          ref={sidebarRef}
          onMouseEnter={handleHoverOpen}
          onMouseLeave={handleHoverLeave}
          className="fixed top-16 left-0 bottom-0 w-64 bg-[#0a1526] text-slate-100 border-r border-white/10 shadow-2xl p-5 z-30 overflow-y-auto qrx-slide-left"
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
              const badgeVal = item.badgeKey ? counts[item.badgeKey] || 0 : 0;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  className={`px-3.5 py-2.5 rounded-lg font-medium flex items-center justify-between gap-2 ${
                    active
                      ? 'bg-cyan-500 text-white font-semibold shadow-sm'
                      : 'text-cyan-100 hover:bg-cyan-800/60 hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  {badgeVal > 0 && (
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full font-bold ${
                        active ? 'bg-white text-cyan-700' : 'bg-amber-400 text-slate-900'
                      }`}
                    >
                      {badgeVal}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
          <div className="pt-4 mt-4 border-t border-cyan-800/80">
            <button
              type="button"
              onClick={handleLogoutAll}
              className="w-full text-left px-3.5 py-2 rounded-lg text-xs font-medium text-amber-200 hover:bg-red-900/40 hover:text-white cursor-pointer"
            >
              Logout All Devices
            </button>
          </div>
        </aside>
      )}

      {/* Centered Admin Content */}
      <div className="max-w-5xl mx-auto pt-12">{children}</div>
    </>
  );
}
