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
      }, 1250);
      const hideTimer = setTimeout(() => {
        setVisible(false);
        document.documentElement.classList.remove('qrx-splash-active');
      }, 1700);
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
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center text-white transition-opacity duration-500 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        background: 'linear-gradient(135deg, #083344 0%, #0e7490 50%, #06b6d4 100%)',
      }}
    >
      <button
        type="button"
        onClick={() => {
          document.documentElement.classList.remove('qrx-splash-active');
          setVisible(false);
        }}
        className="absolute top-5 right-5 text-xs bg-white/15 border border-white/25 text-cyan-50 px-3 py-1.5 rounded-full hover:bg-white/25 cursor-pointer"
      >
        Skip →
      </button>

      <div className="flex flex-col items-center text-center px-6 space-y-5 qrx-fade-up">
        <div className="relative flex items-center justify-center">
          <span className="absolute w-24 h-24 rounded-2xl bg-cyan-300/30 qrx-pulse-ring" />
          <span className="relative inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-white text-cyan-800 text-4xl font-extrabold shadow-xl border-4 border-cyan-200">
            Q
          </span>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs uppercase tracking-[0.25em] text-cyan-200 font-semibold">
            Welcome to
          </p>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white">
            Qorvexa Internships
          </h2>
          <p className="text-sm text-cyan-100">
            Project-Based Virtual Internships &amp; Verified Certification Portal
          </p>
        </div>

        <div className="w-56 h-1.5 bg-white/20 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-amber-300 via-white to-cyan-200 rounded-full qrx-progress-bar" />
        </div>
      </div>
    </div>
  );
}
