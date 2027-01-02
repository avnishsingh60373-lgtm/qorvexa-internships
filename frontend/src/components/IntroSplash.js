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

      {/* Pure Self-Drawing Letter Q Animation (No box, no ring, no loader) */}
      <div className="flex flex-col items-center gap-4">
        <svg
          width="112"
          height="112"
          viewBox="0 0 120 120"
          fill="none"
          aria-label="Qorvexa"
          className="overflow-visible"
        >
          <defs>
            <linearGradient id="qrxStrokeGrad" x1="12" y1="12" x2="108" y2="108" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ff6b4a" />
              <stop offset="55%" stopColor="#f05a40" />
              <stop offset="100%" stopColor="#e11d48" />
            </linearGradient>
          </defs>
          <circle
            cx="56"
            cy="56"
            r="44"
            stroke="url(#qrxStrokeGrad)"
            strokeWidth="12"
            strokeLinecap="round"
            transform="rotate(-90 56 56)"
            className="qrx-draw-circle"
          />
          <line
            x1="72"
            y1="72"
            x2="106"
            y2="106"
            stroke="url(#qrxStrokeGrad)"
            strokeWidth="12"
            strokeLinecap="round"
            className="qrx-draw-tail"
          />
        </svg>

        <span className="text-sm sm:text-base font-extrabold uppercase text-white/95 qrx-q-wordmark">
          Qorvexa
        </span>
      </div>
    </div>,
    document.body
  );
}
