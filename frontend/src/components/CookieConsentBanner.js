'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

const STORAGE_KEY = 'qorvexa_cookie_consent';

export default function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(STORAGE_KEY)) {
        setVisible(true);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function saveChoice(choice) {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ choice, savedAt: new Date().toISOString() })
      );
    } catch {
      // ignore
    }
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Cookie consent"
      className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:max-w-md z-50 rounded-2xl bg-[#0a1526] text-white border border-white/20 shadow-2xl p-4 space-y-3"
    >
      <div className="space-y-1 text-xs leading-relaxed">
        <p className="font-extrabold text-sm text-white">Your Privacy &amp; Cookie Choices</p>
        <p className="text-slate-200">
          We use only essential cookies for secure login (<code>httpOnly</code> JWT) and CSRF
          protection. We do <strong>not</strong> use advertising or tracking cookies. Read our{' '}
          <Link href="/cookies" className="text-cyan-300 underline font-semibold hover:text-white">
            Cookies Policy
          </Link>{' '}
          and{' '}
          <Link href="/privacy" className="text-cyan-300 underline font-semibold hover:text-white">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => saveChoice('essential_only')}
          className="flex-1 bg-white text-[#0a1526] px-3.5 py-2 rounded-xl text-xs font-extrabold hover:bg-slate-100 cursor-pointer"
        >
          Essential Only
        </button>
        <button
          type="button"
          onClick={() => saveChoice('accepted')}
          className="flex-1 bg-white/15 border border-white/30 text-white px-3.5 py-2 rounded-xl text-xs font-extrabold hover:bg-white/25 cursor-pointer"
        >
          Accept &amp; Close
        </button>
      </div>
    </div>
  );
}
