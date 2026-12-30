import Link from 'next/link';
import Breadcrumbs from '../../components/Breadcrumbs';
import { API_BASE } from '../../lib/api';
import { buildMetadata } from '../../lib/seo';

export const revalidate = 30;

async function getCatalogStats() {
  try {
    const res = await fetch(`${API_BASE}/public/settings`, { next: { revalidate: 30 } });
    if (!res.ok) return { totalInternships: 0, totalCategories: 12 };
    const data = await res.json();
    return {
      totalInternships: Number(data.totalInternships) || 0,
      totalCategories: Number(data.totalCategories) || 12,
    };
  } catch {
    return { totalInternships: 0, totalCategories: 12 };
  }
}

export async function generateMetadata() {
  return buildMetadata({
    title: 'Qorvexa Internships | About Us',
    description:
      'About Qorvexa Internships — project-based virtual internships with real GitHub deliverables and verifiable certificates.',
    path: '/about',
  });
}

export default async function AboutPage() {
  const { totalInternships, totalCategories } = await getCatalogStats();
  const trackLabel = totalInternships > 0 ? `${Math.floor(totalInternships / 10) * 10}+` : '200+';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Breadcrumbs items={[{ label: 'About' }]} />

      <div className="relative overflow-hidden text-white rounded-2xl p-8 shadow-xl border border-white/15 qrx-tidewell-hero qrx-ent-fade-up">
        <div className="pointer-events-none absolute inset-0 qrx-fluted-glass qrx-fluted-flow-3 opacity-80" />
        <div className="relative">
          <span className="inline-block text-xs font-semibold uppercase tracking-wider qrx-glass-pill text-slate-100 px-3 py-1 rounded-full mb-3">
            Our Mission
          </span>
          <h1 className="text-3xl font-extrabold qrx-text-track-1">About Qorvexa</h1>
          <p className="text-sm text-slate-200 mt-2 max-w-2xl">
            Practical, project-first virtual internships built around real GitHub repositories and verifiable credentials.
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 space-y-5 shadow-sm qrx-blur-in-2">
        <p className="text-sm text-slate-700 leading-relaxed">
          Qorvexa is a project-based virtual internship platform focused on practical
          engineering and digital execution. Instead of passive video lectures, every internship
          requires students to build 3 structured project phases, publish their source code on
          GitHub, and demonstrate their working solution.
        </p>
        <p className="text-sm text-slate-700 leading-relaxed">
          Every issued certificate carries a unique serial number, Code128 barcode, QR verification
          link, and authorized signature, and can be verified publicly at any time.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          {[
            { k: `${trackLabel} Tracks`, v: `Across ${totalCategories} Tech Domains` },
            { k: '3 Milestones', v: 'Sequential GitHub Phases' },
            { k: 'QR + Barcode', v: 'Instant Public Verification' },
          ].map((stat, idx) => (
            <div key={stat.k} className={`bg-slate-50 border border-slate-200 rounded-xl p-3.5 shadow-xs qrx-card-interactive qrx-grid-item-${idx + 1}`}>
              <p className="font-bold text-sm text-[#0a1526]">{stat.k}</p>
              <p className="text-xs text-slate-500">{stat.v}</p>
            </div>
          ))}
        </div>
        <div className="pt-2 flex flex-wrap gap-3 text-sm">
          <Link href="/internships" className="inline-flex items-center qrx-btn-coral px-5 py-2.5 rounded-full font-semibold">
            Explore Internships →
          </Link>
          <Link href="/verify" className="inline-flex items-center bg-white border border-slate-300 text-[#0a1526] px-5 py-2.5 rounded-full font-semibold hover:bg-slate-50">
            Verify a Certificate →
          </Link>
        </div>
      </div>
    </div>
  );
}
