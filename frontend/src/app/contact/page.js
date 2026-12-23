import Link from 'next/link';
import Breadcrumbs from '../../components/Breadcrumbs';
import { buildMetadata } from '../../lib/seo';
import ContactClient from './ContactClient';

export async function generateMetadata() {
  return buildMetadata({
    title: 'Contact Us | Qorvexa Internships',
    description:
      'Contact Qorvexa Internships for questions about virtual internships, payments, or certificates.',
    path: '/contact',
  });
}

export default function ContactPage() {
  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <Breadcrumbs items={[{ label: 'Contact' }]} />

      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        <div
          className="md:col-span-2 text-white rounded-2xl p-7 shadow-md flex flex-col justify-between space-y-6 border border-cyan-500/40"
          style={{ background: 'linear-gradient(135deg, #0e7490 0%, #06b6d4 100%)' }}
        >
          <div className="space-y-3">
            <span className="inline-block text-xs font-semibold uppercase tracking-wider bg-white/15 text-white px-3 py-1 rounded-full">
              Support
            </span>
            <h1 className="text-3xl font-extrabold">Contact Us</h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Questions about an internship, payment, or certificate verification? Send us a message.
            </p>
          </div>

          <div className="space-y-3 border-t border-cyan-800/60 pt-5 text-sm">
            <div>
              <strong className="text-white block text-xs uppercase tracking-wide mb-2">
                Quick Links
              </strong>
              <div className="flex flex-wrap gap-2">
                <Link href="/faq" className="inline-flex items-center bg-cyan-800/70 border border-cyan-600/60 text-cyan-100 hover:bg-cyan-700 px-3 py-1.5 rounded-lg text-xs font-medium">
                  FAQ →
                </Link>
                <Link href="/verify" className="inline-flex items-center bg-cyan-800/70 border border-cyan-600/60 text-cyan-100 hover:bg-cyan-700 px-3 py-1.5 rounded-lg text-xs font-medium">
                  Verify Certificate →
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="md:col-span-3">
          <ContactClient />
        </div>
      </div>
    </div>
  );
}
