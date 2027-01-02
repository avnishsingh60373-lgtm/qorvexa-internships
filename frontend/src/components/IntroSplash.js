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
    }, 1150);

    const hideTimer = setTimeout(() => {
      dismiss();
    }, 1550);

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
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#07101f] text-white transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle Skip pill */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          dismiss();
        }}
        className="absolute top-5 right-5 z-20 text-[11px] font-semibold text-slate-300 hover:text-white bg-white/5 hover:bg-white/15 px-3.5 py-1.5 rounded-full border border-white/10 cursor-pointer transition"
      >
        Skip
      </button>

      {/* Pure Animated Q Logo (No outer ring or spinner) */}
      <div className="flex flex-col items-center gap-4">
        <div className="relative overflow-hidden inline-flex items-center justify-center w-20 h-20 rounded-[22px] bg-gradient-to-br from-[#ff6b4a] via-[#f05a40] to-[#e11d48] text-white text-[44px] font-black shadow-[0_18px_48px_-8px_rgba(240,90,64,0.65)] qrx-logo-pop">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-transparent via-white/45 to-transparent qrx-logo-sheen"
          />
          <span className="relative leading-none">Q</span>
        </div>

        <span
          className="text-base font-extrabold tracking-[0.22em] uppercase text-white/95 qrx-fade-in"
          style={{ animationDelay: '0.28s' }}
        >
          Qorvexa
        </span>
      </div>
    </div>,
    document.body
  );
}
