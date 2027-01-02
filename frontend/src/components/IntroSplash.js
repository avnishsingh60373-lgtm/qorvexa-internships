'use client';

import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

const INTRO_SEEN_KEY = 'qorvexa_intro_seen';
const BRAND_LETTERS = ['o', 'r', 'v', 'e', 'x', 'a'];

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
    }, 1700);

    const hideTimer = setTimeout(() => {
      dismiss();
    }, 2000);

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
      className={`fixed inset-0 z-[9999] flex items-center justify-center bg-[#f8fafc] transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle Skip pill */}
      <button
        type="button"
        aria-label="Skip intro animation"
        onClick={(e) => {
          e.stopPropagation();
          dismiss();
        }}
        className="absolute top-5 right-5 z-20 text-[11px] font-semibold text-slate-500 hover:text-[#0a1526] bg-white hover:bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200 shadow-sm cursor-pointer transition"
      >
        Skip
      </button>

      {/* Reference-Inspired 4-Arc Snap Forming Q + Letter-by-Letter "orvexa" Reveal */}
      <div className="flex items-center justify-center select-none px-4">
        <span className="sr-only">Qorvexa</span>
        <div className="relative w-12 h-12 sm:w-14 sm:h-14 shrink-0 flex items-center justify-center qrx-snap-group">
          <svg
            viewBox="0 0 64 64"
            fill="none"
            className="w-full h-full overflow-visible"
            aria-hidden="true"
          >
            {/* Top-left circular arc (Midnight Navy) */}
            <path
              d="M10.30 27.53 A20 20 0 0 1 26.53 11.30"
              stroke="#0a1526"
              strokeWidth="8.5"
              strokeLinecap="round"
              className="qrx-br-tl"
            />
            {/* Top-right circular arc (Coral) */}
            <path
              d="M33.47 11.30 A20 20 0 0 1 49.70 27.53"
              stroke="#f05a40"
              strokeWidth="8.5"
              strokeLinecap="round"
              className="qrx-br-tr"
            />
            {/* Bottom-right circular arc (Midnight Navy) */}
            <path
              d="M49.70 34.47 A20 20 0 0 1 33.47 50.70"
              stroke="#0a1526"
              strokeWidth="8.5"
              strokeLinecap="round"
              className="qrx-br-br"
            />
            {/* Bottom-left circular arc (Coral) */}
            <path
              d="M26.53 50.70 A20 20 0 0 1 10.30 34.47"
              stroke="#f05a40"
              strokeWidth="8.5"
              strokeLinecap="round"
              className="qrx-br-bl"
            />
            {/* Diagonal Q tail sweeping out cleanly */}
            <path
              d="M36 38 L54 56"
              stroke="#f05a40"
              strokeWidth="8.5"
              strokeLinecap="round"
              className="qrx-q-tail-snap"
            />
          </svg>

          {/* Center snapping core dot (dissolves cleanly into hollow Q) */}
          <span
            aria-hidden="true"
            className="absolute w-5 h-5 sm:w-6 sm:h-6 rounded-full qrx-snap-core"
          />
        </div>

        {/* Letter-by-letter brand suffix completing "Qorvexa" */}
        <div
          aria-hidden="true"
          className="qrx-word-reveal whitespace-nowrap flex items-baseline pb-0.5"
        >
          {BRAND_LETTERS.map((ch, idx) => (
            <span
              key={`${ch}-${idx}`}
              style={{ animationDelay: `${0.78 + idx * 0.075}s` }}
              className="qrx-letter-in text-4xl sm:text-5xl font-extrabold tracking-tight text-[#0a1526] leading-none"
            >
              {ch}
            </span>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
}
