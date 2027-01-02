'use client';

import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

const INTRO_SEEN_KEY = 'qorvexa_intro_seen';
const BRAND_LETTERS = ['Q', 'o', 'r', 'v', 'e', 'x', 'a'];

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
    }, 1550);

    const hideTimer = setTimeout(() => {
      dismiss();
    }, 1900);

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
        onClick={(e) => {
          e.stopPropagation();
          dismiss();
        }}
        className="absolute top-5 right-5 z-20 text-[11px] font-semibold text-slate-500 hover:text-[#0a1526] bg-white hover:bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200 shadow-sm cursor-pointer transition"
      >
        Skip
      </button>

      {/* Reference-Inspired 4-Bracket Snap + Letter-by-Letter Qorvexa Reveal */}
      <div className="flex items-center justify-center select-none px-4">
        <div className="relative w-14 h-14 sm:w-16 sm:h-16 shrink-0 flex items-center justify-center qrx-snap-group">
          <svg
            viewBox="0 0 64 64"
            fill="none"
            className="w-full h-full overflow-visible"
            aria-hidden="true"
          >
            {/* Top-left bracket (Midnight Navy) */}
            <path
              d="M7 23 V13 Q7 7 13 7 H23"
              stroke="#0a1526"
              strokeWidth="7.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="qrx-br-tl"
            />
            {/* Top-right bracket (Coral) */}
            <path
              d="M41 7 H51 Q57 7 57 13 V23"
              stroke="#f05a40"
              strokeWidth="7.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="qrx-br-tr"
            />
            {/* Bottom-right bracket (Midnight Navy) */}
            <path
              d="M57 41 V51 Q57 57 51 57 H41"
              stroke="#0a1526"
              strokeWidth="7.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="qrx-br-br"
            />
            {/* Bottom-left bracket (Coral) */}
            <path
              d="M23 57 H13 Q7 57 7 51 V41"
              stroke="#f05a40"
              strokeWidth="7.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="qrx-br-bl"
            />
          </svg>

          {/* Center snapping core dot */}
          <span
            aria-hidden="true"
            className="absolute w-6 h-6 sm:w-7 sm:h-7 rounded-full qrx-snap-core"
          />
        </div>

        {/* Letter-by-letter brand reveal */}
        <div
          aria-label="Qorvexa"
          className="qrx-word-reveal whitespace-nowrap flex items-baseline"
        >
          {BRAND_LETTERS.map((ch, idx) => (
            <span
              key={`${ch}-${idx}`}
              style={{ animationDelay: `${0.68 + idx * 0.06}s` }}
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
