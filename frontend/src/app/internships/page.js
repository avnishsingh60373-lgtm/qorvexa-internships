import Breadcrumbs from '../../components/Breadcrumbs';
import { API_BASE } from '../../lib/api';
import { buildMetadata } from '../../lib/seo';
import InternshipsClient from './InternshipsClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  return buildMetadata({
    title: 'Qorvexa Internships | Explore All Tracks',
    description:
      'Explore project-based virtual internships in Web Dev, Python, Java, ML, Cloud, Cyber Security, and more.',
    path: '/internships',
  });
}

async function getInitialInternships() {
  try {
    const res = await fetch(`${API_BASE}/public/internships?limit=500`, { next: { revalidate: 30 } });
    if (!res.ok) return { internships: [], categories: [], total: 0 };
    return await res.json();
  } catch {
    return { internships: [], categories: [], total: 0 };
  }
}

export default async function InternshipsPage() {
  const data = await getInitialInternships();
  const totalCount = data.total || (data.internships || []).length;
  const catCount = (data.categories || []).length;

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumbs items={[{ label: 'Internships' }]} />
        <div className="relative overflow-hidden text-white rounded-3xl p-7 sm:p-9 shadow-xl border border-white/20 qrx-tidewell-hero qrx-iris-in-1">
          <div className="pointer-events-none absolute inset-0 qrx-fluted-glass qrx-glass-shimmer-1 opacity-80" />
          <div
            className="hidden sm:block pointer-events-none absolute -top-16 -right-12 w-60 h-60 rounded-full blur-3xl qrx-aura-1"
            style={{ background: 'radial-gradient(circle, rgba(240,90,64,0.42) 0%, transparent 70%)' }}
          />
          <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider qrx-glass-pill text-white border border-white/30 px-3.5 py-1 rounded-full">
                <span className="w-2 h-2 rounded-full bg-[#f05a40] qrx-dot-blink" />
                {totalCount > 0 ? `${totalCount} Active Tracks` : 'Live Project Tracks'}
              </span>
              <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight qrx-text-track-1">
                Explore All Internships
              </h1>
              <p className="text-sm text-slate-100 max-w-xl">
                Pick a track{catCount > 0 ? ` across ${catCount} tech domains` : ''}, build 3 real GitHub project phases with Hindi &amp; English guides, and earn your verified certificate.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="qrx-glass-pill border border-white/30 px-3 py-1.5 rounded-full text-white font-bold">
                Free Enrollment
              </span>
              <span className="bg-[#f05a40] border border-orange-200 px-3 py-1.5 rounded-full text-white font-bold shadow-md qrx-coral-beam-1">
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
