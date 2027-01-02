import React from 'react';
import { resolveInternshipLogos } from '../lib/internshipLogos';
import InternshipLogoIcon from './InternshipLogoIcon';

const DOMAIN_THEMES = {
  'Web Dev': {
    bg: 'linear-gradient(135deg, #0f172a 0%, #312e81 52%, #f05a40 100%)',
    tag: 'bg-orange-50 text-[#c93f26] border-orange-200',
    icon: (
      <svg aria-hidden="true" className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="16 18 22 12 16 6" />
        <polyline points="8 6 2 12 8 18" />
        <line x1="14" y1="4" x2="10" y2="20" />
      </svg>
    ),
  },
  Python: {
    bg: 'linear-gradient(135deg, #0c2340 0%, #0e7490 55%, #f59e0b 100%)',
    tag: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: (
      <svg aria-hidden="true" className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3c-3.5 0-4 1.5-4 3.5V9h8V8a2 2 0 0 0-2-2h-2" />
        <path d="M8 9H5.5C3.5 9 3 10.5 3 13s.5 4 2.5 4H8" />
        <path d="M12 21c3.5 0 4-1.5 4-3.5V15H8v1a2 2 0 0 0 2 2h2" />
        <path d="M16 15h2.5c2 0 2.5-1.5 2.5-4s-.5-4-2.5-4H16" />
      </svg>
    ),
  },
  Java: {
    bg: 'linear-gradient(135deg, #1c1917 0%, #9a3412 52%, #f97316 100%)',
    tag: 'bg-orange-50 text-orange-800 border-orange-200',
    icon: (
      <svg aria-hidden="true" className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
        <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
        <line x1="6" y1="2" x2="6" y2="4" />
        <line x1="10" y1="2" x2="10" y2="4" />
        <line x1="14" y1="2" x2="14" y2="4" />
      </svg>
    ),
  },
  'C/DSA': {
    bg: 'linear-gradient(135deg, #0a1526 0%, #1e3a8a 52%, #38bdf8 100%)',
    tag: 'bg-sky-50 text-sky-800 border-sky-200',
    icon: (
      <svg aria-hidden="true" className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="18" cy="5" r="3" />
        <circle cx="6" cy="12" r="3" />
        <circle cx="18" cy="19" r="3" />
        <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
        <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
      </svg>
    ),
  },
  'Data Science': {
    bg: 'linear-gradient(135deg, #0a1526 0%, #0f766e 50%, #2dd4bf 100%)',
    tag: 'bg-teal-50 text-teal-800 border-teal-200',
    icon: (
      <svg aria-hidden="true" className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    ),
  },
  ML: {
    bg: 'linear-gradient(135deg, #1e1b4b 0%, #6d28d9 50%, #ec4899 100%)',
    tag: 'bg-purple-50 text-purple-800 border-purple-200',
    icon: (
      <svg aria-hidden="true" className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="4" width="16" height="16" rx="2" />
        <rect x="9" y="9" width="6" height="6" />
        <path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3" />
      </svg>
    ),
  },
  Flutter: {
    bg: 'linear-gradient(135deg, #082f49 0%, #0284c7 52%, #38bdf8 100%)',
    tag: 'bg-sky-50 text-sky-800 border-sky-200',
    icon: (
      <svg aria-hidden="true" className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="5" y="2" width="14" height="20" rx="2" />
        <line x1="12" y1="18" x2="12.01" y2="18" />
      </svg>
    ),
  },
  Android: {
    bg: 'linear-gradient(135deg, #052e16 0%, #15803d 52%, #4ade80 100%)',
    tag: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: (
      <svg aria-hidden="true" className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 10v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
        <path d="M6 10a6 6 0 0 1 12 0" />
        <line x1="9" y1="4" x2="10" y2="6" />
        <line x1="15" y1="4" x2="14" y2="6" />
      </svg>
    ),
  },
  'AWS/Cloud': {
    bg: 'linear-gradient(135deg, #0a1526 0%, #1d4ed8 48%, #06b6d4 100%)',
    tag: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    icon: (
      <svg aria-hidden="true" className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
      </svg>
    ),
  },
  'Cyber Security': {
    bg: 'linear-gradient(135deg, #020617 0%, #0f766e 52%, #10b981 100%)',
    tag: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: (
      <svg aria-hidden="true" className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
  },
  'UI/UX': {
    bg: 'linear-gradient(135deg, #3b0764 0%, #be185d 52%, #fb7185 100%)',
    tag: 'bg-rose-50 text-rose-800 border-rose-200',
    icon: (
      <svg aria-hidden="true" className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
        <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
        <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
        <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
        <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
      </svg>
    ),
  },
  'Digital Marketing': {
    bg: 'linear-gradient(135deg, #431407 0%, #c2410c 48%, #f43f5e 100%)',
    tag: 'bg-orange-50 text-orange-800 border-orange-200',
    icon: (
      <svg aria-hidden="true" className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="m3 11 18-5v12L3 14v-3z" />
        <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />
      </svg>
    ),
  },
};

export function getDomainTagClass(category) {
  return DOMAIN_THEMES[category]?.tag || 'bg-orange-50 text-[#c93f26] border-orange-200';
}

export default function InternshipCardBanner({ category, title, level, duration }) {
  const theme = DOMAIN_THEMES[category] || DOMAIN_THEMES['AWS/Cloud'];
  const logos = resolveInternshipLogos(title, category);

  return (
    <div
      className="relative h-40 w-full overflow-hidden p-4 flex flex-col justify-between text-white"
      style={{ background: theme.bg }}
    >
      {/* Subtle fluted glass overlay — no distracting infinite loops per card */}
      <div className="pointer-events-none absolute inset-0 qrx-fluted-glass opacity-55" />

      {/* Top Pills */}
      <div className="relative flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/20 text-white">
          <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-emerald-300" />
          3 Phases
        </span>
        <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-black/35 text-slate-100">
          {level || 'Beginner'} • {duration || '4 Weeks'}
        </span>
      </div>

      {/* Bottom Official Tech Logos & Title */}
      <div className="relative flex items-end justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center -space-x-2 shrink-0 transition-transform duration-300 group-hover:scale-105">
            {logos.map((logo, idx) => (
              <div key={`${logo.name}-${idx}`} className={idx > 0 ? 'ring-2 ring-white/40 rounded-xl' : ''}>
                <InternshipLogoIcon
                  logo={logo}
                  fallbackIcon={theme.icon}
                  size={logos.length > 1 ? 'sm' : 'md'}
                />
              </div>
            ))}
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/85 truncate">
              {category}
            </p>
            <p className="text-xs font-semibold text-white truncate drop-shadow-sm">
              {title}
            </p>
          </div>
        </div>
        <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide bg-white text-[#0a1526] px-2 py-0.5 rounded-md shadow-xs">
          QR Cert
        </span>
      </div>
    </div>
  );
}
