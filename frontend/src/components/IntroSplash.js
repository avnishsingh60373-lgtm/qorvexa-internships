'use client';

import { useEffect, useState } from 'react';

export default function IntroSplash() {
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem('qorvexa_intro_seen') === '1') {
        return;
      }
      sessionStorage.setItem('qorvexa_intro_seen', '1');
      document.documentElement.classList.add('qrx-splash-active');
      setVisible(true);

      const fadeTimer = setTimeout(() => {
        setFading(true);
        document.documentElement.classList.remove('qrx-splash-active');
      }, 2400);
      const hideTimer = setTimeout(() => {
        setVisible(false);
        document.documentElement.classList.remove('qrx-splash-active');
      }, 3000);
      return () => {
        clearTimeout(fadeTimer);
        clearTimeout(hideTimer);
        document.documentElement.classList.remove('qrx-splash-active');
      };
    } catch {
      document.documentElement.classList.remove('qrx-splash-active');
      return undefined;
    }
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center text-white transition-opacity duration-700 qrx-tidewell-hero ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="pointer-events-none absolute inset-0 qrx-fluted-glass qrx-fluted-animate opacity-80" />
      <button
        type="button"
        onClick={() => {
          document.documentElement.classList.remove('qrx-splash-active');
          setVisible(false);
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
    </div>
  );
}
