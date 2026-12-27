import Link from 'next/link';
import Breadcrumbs from '../../components/Breadcrumbs';
import { buildMetadata } from '../../lib/seo';
import ContactClient from './ContactClient';

export async function generateMetadata() {
  return buildMetadata({
    title: 'Qorvexa Internships | Contact Us',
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
        <div className="md:col-span-2 relative overflow-hidden text-white rounded-2xl p-7 shadow-xl flex flex-col justify-between space-y-6 border border-white/15 qrx-tidewell-hero qrx-ent-fade-left">
          <div className="pointer-events-none absolute inset-0 qrx-fluted-glass qrx-fluted-flow-5 opacity-80" />
          <div className="relative space-y-3">
            <span className="inline-block text-xs font-semibold uppercase tracking-wider qrx-glass-pill text-white px-3 py-1 rounded-full">
              Support
            </span>
            <h1 className="text-3xl font-extrabold">Contact Us</h1>
            <p className="text-sm text-slate-200 leading-relaxed">
              Questions about an internship, payment, or certificate verification? Send us a message.
            </p>
          </div>

          <div className="relative space-y-3 border-t border-white/15 pt-5 text-sm">
            <div>
              <strong className="text-white block text-xs uppercase tracking-wide mb-2">
                Quick Links
              </strong>
              <div className="flex flex-wrap gap-2">
                <Link href="/faq" className="inline-flex items-center qrx-glass-pill text-white hover:bg-white/20 px-3 py-1.5 rounded-full text-xs font-medium">
                  FAQ →
                </Link>
                <Link href="/verify" className="inline-flex items-center qrx-glass-pill text-white hover:bg-white/20 px-3 py-1.5 rounded-full text-xs font-medium">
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
