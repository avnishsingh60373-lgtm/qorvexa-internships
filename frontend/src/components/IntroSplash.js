'use client';

import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

const INTRO_SEEN_KEY = 'qorvexa_intro_seen';

export default function IntroSplash() {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);

  const dismiss = useCallback(() => {
    try {
      sessionStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      // ignore storage errors
    }
    document.documentElement.classList.remove('qrx-splash-active');
    setVisible(false);
    setFading(false);
  }, []);

  useEffect(() => {
    setMounted(true);
    try {
      if (sessionStorage.getItem(INTRO_SEEN_KEY) === '1') {
        document.documentElement.classList.remove('qrx-splash-active');
        return;
      }
      setVisible(true);
    } catch {
      document.documentElement.classList.remove('qrx-splash-active');
    }
  }, []);

  useEffect(() => {
    if (!visible) return undefined;

    document.documentElement.classList.add('qrx-splash-active');

    const fadeTimer = setTimeout(() => {
      setFading(true);
      document.documentElement.classList.remove('qrx-splash-active');
    }, 2000);

    const hideTimer = setTimeout(() => {
      dismiss();
    }, 2650);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') dismiss();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
      window.removeEventListener('keydown', onKeyDown);
      document.documentElement.classList.remove('qrx-splash-active');
    };
  }, [visible, dismiss]);

  if (!mounted || !visible) return null;

  return createPortal(
    <div
      role="presentation"
      onClick={dismiss}
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center text-white transition-opacity duration-500 qrx-tidewell-hero ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="pointer-events-none absolute inset-0 qrx-fluted-glass qrx-fluted-animate opacity-80" />
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          dismiss();
        }}
        className="absolute top-5 right-5 z-20 text-xs bg-white/15 border border-white/30 text-white px-4 py-2 rounded-full hover:bg-[#f05a40] hover:border-[#f05a40] cursor-pointer shadow-md"
      >
        Skip →
      </button>

      <div className="relative z-10 flex flex-col items-center text-center px-6 space-y-5 qrx-fade-up">
        <div className="relative flex items-center justify-center">
          <span className="absolute w-24 h-24 rounded-2xl bg-[#f05a40]/40 qrx-pulse-ring" />
          <span className="relative inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-[#f05a40] to-[#d9482e] text-white text-4xl font-extrabold shadow-2xl border-2 border-white/30">
            Q
          </span>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs uppercase tracking-[0.25em] text-orange-200 font-semibold">
            Welcome to
          </p>
          <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white qrx-text-reveal">
            Qorvexa
          </h2>
          <p className="text-sm text-slate-200">
            Project-Based Virtual Internships &amp; Verified Certification Portal
          </p>
        </div>

        <div className="w-56 h-1.5 bg-white/20 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-[#f05a40] via-amber-300 to-white rounded-full qrx-progress-bar" />
        </div>
      </div>
    </div>,
    document.body
  );
}
