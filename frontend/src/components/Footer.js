'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';

export default function Footer() {
  const [accreditation, setAccreditation] = useState('');
  const [totalInternships, setTotalInternships] = useState(0);
  const [totalCategories, setTotalCategories] = useState(0);

  useEffect(() => {
    apiFetch('/public/settings')
      .then((d) => {
        setAccreditation(d.accreditationText || '');
        if (typeof d.totalInternships === 'number') setTotalInternships(d.totalInternships);
        if (typeof d.totalCategories === 'number') setTotalCategories(d.totalCategories);
      })
      .catch(() => {});
  }, []);

  return (
    <footer className="relative overflow-hidden bg-[#07101f] text-slate-200 text-sm mt-20 pb-16 sm:pb-24 md:pb-0">
      {/* Glowing coral-to-cyan top accent bar */}
      <div className="h-1 w-full bg-gradient-to-r from-[#f05a40] via-[#e11d48] to-[#06b6d4]" />
      {/* Subtle fluted glass & aura */}
      <div className="pointer-events-none absolute inset-0 qrx-fluted-glass opacity-35" />
      <div
        className="pointer-events-none absolute -top-24 right-10 w-72 h-72 rounded-full blur-3xl opacity-30 qrx-aura-2"
        style={{ background: 'radial-gradient(circle, rgba(240,90,64,0.6) 0%, transparent 70%)' }}
      />
      <div
        className="pointer-events-none absolute -bottom-24 left-10 w-72 h-72 rounded-full blur-3xl opacity-25 qrx-float-3"
        style={{ background: 'radial-gradient(circle, rgba(6,182,212,0.55) 0%, transparent 70%)' }}
      />

      <div className="relative max-w-6xl mx-auto px-4 py-10 sm:py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
        <div className="col-span-2 space-y-4">
          <div className="space-y-1">
            <div aria-label="Qorvexa" className="flex items-center gap-0.5">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-gradient-to-br from-[#ff6b4a] via-[#f05a40] to-[#e11d48] text-white text-base font-extrabold shadow-lg qrx-coral-beam-2">
                Q
              </span>
              <p className="font-extrabold text-white text-xl tracking-tight leading-none">orvexa</p>
            </div>
            <p className="text-[11px] text-slate-400">Project-Based Virtual Internships</p>
          </div>

          <p className="text-slate-300 text-xs sm:text-sm max-w-md leading-relaxed">
            Structured 3-phase project internships with real GitHub repositories, Hindi &amp; English video guides, and QR &amp; barcode-verified certificates.
          </p>

          <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
            {totalInternships > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-white">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                {totalInternships} Live Tracks
              </span>
            )}
            {totalCategories > 0 && (
              <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-slate-100">
                {totalCategories} Tech Domains
              </span>
            )}
            <Link
              href="/verify"
              className="px-3 py-1 rounded-full bg-[#f05a40]/20 border border-[#f05a40]/40 text-orange-200 hover:bg-[#f05a40] hover:text-white transition"
            >
              ✓ Public QR Verify
            </Link>
          </div>

          <div className="text-xs text-slate-300 space-y-1">
            <p className="font-semibold text-white">Qorvexa Internships (India) • Enrollment is Free • No Hidden Fees</p>
            <p>
              Support:{' '}
              <Link href="/contact" className="text-cyan-300 underline hover:text-white font-semibold">
                Contact Form →
              </Link>
            </p>
            {accreditation && <p className="text-slate-300">{accreditation}</p>}
          </div>
        </div>

        <div>
          <p className="font-bold text-white text-xs uppercase tracking-widest mb-3.5">Platform</p>
          <ul className="space-y-2.5 text-xs">
            <li><Link href="/internships" className="text-slate-300 hover:text-white hover:translate-x-1 inline-block transition">Browse Internships</Link></li>
            <li><Link href="/vault" className="text-slate-300 hover:text-white hover:translate-x-1 inline-block transition">Daily Coin Vault</Link></li>
            <li><Link href="/blog" className="text-slate-300 hover:text-white hover:translate-x-1 inline-block transition">Blog &amp; Guides</Link></li>
            <li><Link href="/how-it-works" className="text-slate-300 hover:text-white hover:translate-x-1 inline-block transition">How It Works</Link></li>
            <li><Link href="/verify" className="text-slate-300 hover:text-white hover:translate-x-1 inline-block transition">Verify Certificate</Link></li>
            <li><Link href="/faq" className="text-slate-300 hover:text-white hover:translate-x-1 inline-block transition">FAQ</Link></li>
          </ul>
        </div>

        <div>
          <p className="font-bold text-white text-xs uppercase tracking-widest mb-3.5">Legal &amp; Support</p>
          <ul className="space-y-2.5 text-xs">
            <li><Link href="/about" className="text-slate-300 hover:text-white hover:translate-x-1 inline-block transition">About Qorvexa</Link></li>
            <li><Link href="/contact" className="text-slate-300 hover:text-white hover:translate-x-1 inline-block transition">Contact Support</Link></li>
            <li><Link href="/privacy" className="text-slate-300 hover:text-white hover:translate-x-1 inline-block transition">Privacy Policy</Link></li>
            <li><Link href="/terms" className="text-slate-300 hover:text-white hover:translate-x-1 inline-block transition">Terms of Service</Link></li>
            <li><Link href="/refund-policy" className="text-slate-300 hover:text-white hover:translate-x-1 inline-block transition">Refund Policy</Link></li>
            <li><Link href="/cookies" className="text-slate-300 hover:text-white hover:translate-x-1 inline-block transition">Cookies Policy</Link></li>
            <li><Link href="/data-deletion" className="text-slate-300 hover:text-white hover:translate-x-1 inline-block transition">Delete Data / Unsubscribe</Link></li>
            <li><Link href="/licenses" className="text-slate-300 hover:text-white hover:translate-x-1 inline-block transition">Licenses &amp; SDK Audit</Link></li>
          </ul>
        </div>
      </div>

      <div className="relative border-t border-white/10 bg-black/20">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-300">
          <p>© {new Date().getFullYear()} Qorvexa Internships. All rights reserved.</p>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-slate-300 hover:text-white font-semibold">Student Login</Link>
            <span className="text-slate-600">•</span>
            <Link href="/register" className="text-[#ff856d] hover:text-white font-semibold">Register</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
