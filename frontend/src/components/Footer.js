'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';

export default function Footer() {
  const [accreditation, setAccreditation] = useState('');

  useEffect(() => {
    apiFetch('/public/settings')
      .then((d) => setAccreditation(d.accreditationText || ''))
      .catch(() => {});
  }, []);

  return (
    <footer className="bg-[#0e2a33] text-slate-300 text-sm mt-16 border-t-4 border-cyan-400 pb-14 md:pb-0">
      <div className="max-w-6xl mx-auto px-4 py-8 sm:py-10 grid grid-cols-2 md:grid-cols-3 gap-6 sm:gap-8">
        <div className="col-span-2 md:col-span-1 space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded bg-cyan-500 text-white text-xs font-extrabold">
              Q
            </span>
            <p className="font-bold text-white text-base">Qorvexa Internships</p>
          </div>
          <p className="text-slate-400 text-xs leading-relaxed">
            3-phase project internships with GitHub repositories, Hindi &amp; English video guides,
            and QR-verified completion certificates.
          </p>
          {accreditation && (
            <p className="text-slate-400 text-xs">{accreditation}</p>
          )}
        </div>

        <div>
          <p className="font-semibold text-white text-xs uppercase tracking-wider mb-3">Platform</p>
          <ul className="space-y-2 text-xs">
            <li><Link href="/internships" className="text-slate-400 hover:text-white">Browse Internships</Link></li>
            <li><Link href="/blog" className="text-slate-400 hover:text-white">Blog &amp; Guides</Link></li>
            <li><Link href="/how-it-works" className="text-slate-400 hover:text-white">How It Works</Link></li>
            <li><Link href="/verify" className="text-slate-400 hover:text-white">Verify Certificate</Link></li>
            <li><Link href="/faq" className="text-slate-400 hover:text-white">FAQ</Link></li>
          </ul>
        </div>

        <div>
          <p className="font-semibold text-white text-xs uppercase tracking-wider mb-3">Legal &amp; Support</p>
          <ul className="space-y-2 text-xs">
            <li><Link href="/about" className="text-slate-400 hover:text-white">About</Link></li>
            <li><Link href="/contact" className="text-slate-400 hover:text-white">Contact</Link></li>
            <li><Link href="/privacy" className="text-slate-400 hover:text-white">Privacy Policy</Link></li>
            <li><Link href="/terms" className="text-slate-400 hover:text-white">Terms of Service</Link></li>
            <li><Link href="/refund-policy" className="text-slate-400 hover:text-white">Refund Policy</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-800/80 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} Qorvexa Internships. All rights reserved.
      </div>
    </footer>
  );
}
