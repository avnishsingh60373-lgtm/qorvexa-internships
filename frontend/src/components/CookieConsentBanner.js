'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import Link from 'next/link';

const STORAGE_KEY = 'qorvexa_cookie_consent';
const CONSENT_VERSION = 'v2';
const LEGAL_PATHS = new Set([
  '/terms',
  '/privacy',
  '/cookies',
  '/refund-policy',
  '/data-deletion',
  '/licenses',
]);

export default function CookieConsentBanner() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [needsConsent, setNeedsConsent] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const isExemptRoute =
    pathname?.startsWith('/admin') || LEGAL_PATHS.has(pathname || '');
  const visible = mounted && needsConsent && !isExemptRoute;

  useEffect(() => {
    setMounted(true);
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        setNeedsConsent(true);
        return;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.termsAccepted || parsed.version !== CONSENT_VERSION) {
        setNeedsConsent(true);
      }
    } catch {
      setNeedsConsent(true);
    }
  }, []);

  useEffect(() => {
    if (!visible) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [visible]);

  function saveChoice(choice) {
    if (!acceptedTerms) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          choice,
          termsAccepted: true,
          version: CONSENT_VERSION,
          savedAt: new Date().toISOString(),
        })
      );
    } catch {
      // ignore storage errors
    }
    setNeedsConsent(false);
  }

  if (!visible) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qrx-consent-title"
      aria-describedby="qrx-consent-desc"
      className="fixed inset-0 z-[9000] bg-[#07101f]/85 sm:bg-[#07101f]/75 sm:backdrop-blur-md flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-white text-[#0a1526] border border-slate-200 shadow-2xl overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#f05a40] via-[#e11d48] to-[#06b6d4]" />
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start gap-3">
            <span className="shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#ff6b4a] via-[#f05a40] to-[#e11d48] text-white text-base font-extrabold shadow-md">
              Q
            </span>
            <div className="min-w-0">
              <h2 id="qrx-consent-title" className="text-base sm:text-lg font-extrabold text-[#0a1526] leading-tight">
                Accept Terms &amp; Cookies
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-600 mt-0.5">
                Please confirm before exploring Qorvexa Internships.
              </p>
            </div>
          </div>

          <div id="qrx-consent-desc" className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700 leading-relaxed space-y-1.5">
            <p>
              We use only <strong>essential cookies</strong> for secure login (
              <code className="text-[11px] bg-slate-200/70 px-1 rounded">httpOnly</code> JWT) and
              CSRF protection. We do <strong>not</strong> use advertising or tracking cookies.
            </p>
            <p className="text-[11px] text-slate-600">
              Review anytime:{' '}
              <Link href="/terms" className="text-[#d9482e] underline font-semibold hover:text-[#0a1526]">
                Terms
              </Link>
              {' • '}
              <Link href="/privacy" className="text-[#d9482e] underline font-semibold hover:text-[#0a1526]">
                Privacy Policy
              </Link>
              {' • '}
              <Link href="/cookies" className="text-[#d9482e] underline font-semibold hover:text-[#0a1526]">
                Cookies Policy
              </Link>
            </p>
          </div>

          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-400 text-[#f05a40] focus:ring-[#f05a40] accent-[#f05a40] shrink-0"
            />
            <span className="text-xs font-semibold text-slate-800 leading-snug">
              I accept the{' '}
              <Link href="/terms" className="underline text-[#0a1526] font-bold hover:text-[#d9482e]">
                Terms of Service
              </Link>
              ,{' '}
              <Link href="/privacy" className="underline text-[#0a1526] font-bold hover:text-[#d9482e]">
                Privacy Policy
              </Link>
              , and essential{' '}
              <Link href="/cookies" className="underline text-[#0a1526] font-bold hover:text-[#d9482e]">
                Cookies Policy
              </Link>
              .
            </span>
          </label>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              disabled={!acceptedTerms}
              onClick={() => saveChoice('essential_only')}
              className={`py-2.5 px-3 rounded-xl text-xs font-extrabold border-2 border-[#0a1526] transition ${
                acceptedTerms
                  ? 'bg-white text-[#0a1526] hover:bg-slate-100 cursor-pointer'
                  : 'bg-slate-100 text-slate-400 border-slate-300 cursor-not-allowed'
              }`}
            >
              Essential Only
            </button>
            <button
              type="button"
              disabled={!acceptedTerms}
              onClick={() => saveChoice('accepted')}
              className={`py-2.5 px-3 rounded-xl text-xs font-extrabold transition ${
                acceptedTerms
                  ? 'qrx-btn-coral-luxe text-white cursor-pointer'
                  : 'bg-slate-300 text-slate-500 cursor-not-allowed'
              }`}
            >
              Accept &amp; Continue
            </button>
          </div>
          {!acceptedTerms && (
            <p className="text-[11px] text-center text-slate-600">
              Tick the box above to unlock the site.
            </p>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
