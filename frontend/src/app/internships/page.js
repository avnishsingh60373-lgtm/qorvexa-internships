import Link from 'next/link';
import Breadcrumbs from '../../components/Breadcrumbs';
import { API_BASE } from '../../lib/api';
import { buildMetadata } from '../../lib/seo';
import InternshipsClient from './InternshipsClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  return buildMetadata({
    title: 'Qorvexa Internships | Browse 50+ Internships',
    description:
      'Explore 50+ project-based virtual internships in Web Dev, Python, Java, ML, Cloud, Cyber Security, and more.',
    path: '/internships',
  });
}

async function getInitialInternships() {
  try {
    const res = await fetch(`${API_BASE}/public/internships?limit=100`, { next: { revalidate: 30 } });
    if (!res.ok) return { internships: [], categories: [] };
    return await res.json();
  } catch {
    return { internships: [], categories: [] };
  }
}

export default async function InternshipsPage() {
  const data = await getInitialInternships();

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumbs items={[{ label: 'Internships' }]} />
        <div className="relative overflow-hidden text-white rounded-3xl p-7 sm:p-9 shadow-xl border border-white/15 qrx-tidewell-hero qrx-ent-fade-up">
          <div className="pointer-events-none absolute inset-0 qrx-fluted-glass qrx-fluted-flow-1 opacity-80" />
          <div
            className="pointer-events-none absolute -top-16 -right-12 w-60 h-60 rounded-full blur-3xl qrx-aura-1"
            style={{ background: 'radial-gradient(circle, rgba(240,90,64,0.38) 0%, transparent 70%)' }}
          />
          <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider qrx-glass-pill text-slate-100 px-3 py-1 rounded-full">
                <span className="w-2 h-2 rounded-full bg-[#f05a40] qrx-dot-blink" />
                {(data.internships || []).length || '60+'} Active Tracks
              </span>
              <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight qrx-text-track-1">
                Explore All Internships
              </h1>
              <p className="text-sm text-slate-200 max-w-xl">
                Pick a track across 12 tech domains, build 3 real GitHub project phases with Hindi &amp; English guides, and earn your verified certificate.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="qrx-glass-pill px-3 py-1.5 rounded-full text-slate-100 font-semibold">
                Free Enrollment
              </span>
              <span className="bg-[#f05a40] px-3 py-1.5 rounded-full text-white font-semibold shadow-md">
                Instant Offer Letter PDF
              </span>
            </div>
          </div>
        </div>
      </div>

      <InternshipsClient
        initialInternships={data.internships || []}
        categories={data.categories || []}
      />
    </div>
  );
}
