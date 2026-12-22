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
    <footer className="bg-slate-900 text-slate-300 text-sm mt-12">
      <div className="max-w-6xl mx-auto px-4 py-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <p className="font-bold text-white text-base mb-2">Qorvexa Internships</p>
          <p className="text-slate-400">
            Structured 3-phase project internships with real GitHub repositories, YouTube demos,
            and verifiable completion certificates.
          </p>
          {accreditation && (
            <p className="text-slate-400 mt-2 text-xs">{accreditation}</p>
          )}
        </div>

        <div>
          <p className="font-semibold text-white mb-2">Platform</p>
          <ul className="space-y-1">
            <li><Link href="/internships" className="hover:text-white">Browse Internships</Link></li>
            <li><Link href="/blog" className="hover:text-white">Blog &amp; Guides</Link></li>
            <li><Link href="/how-it-works" className="hover:text-white">How It Works</Link></li>
            <li><Link href="/verify" className="hover:text-white">Verify Certificate</Link></li>
            <li><Link href="/faq" className="hover:text-white">FAQ</Link></li>
          </ul>
        </div>

        <div>
          <p className="font-semibold text-white mb-2">Legal & Support</p>
          <ul className="space-y-1">
            <li><Link href="/about" className="hover:text-white">About</Link></li>
            <li><Link href="/contact" className="hover:text-white">Contact</Link></li>
            <li><Link href="/privacy" className="hover:text-white">Privacy Policy</Link></li>
            <li><Link href="/terms" className="hover:text-white">Terms of Service</Link></li>
            <li><Link href="/refund-policy" className="hover:text-white">Refund Policy</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} Qorvexa Internships. All rights reserved.
      </div>
    </footer>
  );
}
