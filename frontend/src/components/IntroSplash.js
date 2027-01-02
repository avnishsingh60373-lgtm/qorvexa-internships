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

      {/* Clean Centered Q Logo Loader */}
      <div className="flex flex-col items-center gap-5 qrx-scale-pop">
        <div className="relative flex items-center justify-center w-28 h-28">
          {/* Outer faint track */}
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-[3px] border-white/10"
          />
          {/* Smooth spinning arc */}
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-[3px] border-transparent border-t-[#ff6b4a] border-r-[#e11d48] animate-spin"
            style={{ animationDuration: '0.95s' }}
          />
          {/* Crisp Q logo tile */}
          <span className="inline-flex items-center justify-center w-[72px] h-[72px] rounded-2xl bg-gradient-to-br from-[#ff6b4a] via-[#f05a40] to-[#e11d48] text-white text-4xl font-black shadow-[0_12px_36px_-6px_rgba(240,90,64,0.6)]">
            Q
          </span>
        </div>

        <span className="text-lg font-extrabold tracking-[0.18em] uppercase text-white/95">
          Qorvexa
        </span>
      </div>
    </div>,
    document.body
  );
}
