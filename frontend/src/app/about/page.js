import Link from 'next/link';
import Breadcrumbs from '../../components/Breadcrumbs';
import { buildMetadata } from '../../lib/seo';

export async function generateMetadata() {
  return buildMetadata({
    title: 'About Us | Qorvexa Internships',
    description:
      'About Qorvexa Internships — project-based virtual internships with real GitHub deliverables and verifiable certificates.',
    path: '/about',
  });
}

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Breadcrumbs items={[{ label: 'About' }]} />

      <div
        className="text-white rounded-2xl p-8 shadow-md border border-cyan-500/40"
        style={{ background: 'linear-gradient(135deg, #083344 0%, #0e7490 55%, #06b6d4 100%)' }}
      >
        <span className="inline-block text-xs font-semibold uppercase tracking-wider bg-white/15 text-cyan-50 px-3 py-1 rounded-full mb-3">
          Our Mission
        </span>
        <h1 className="text-3xl font-extrabold">About Qorvexa Internships</h1>
        <p className="text-sm text-cyan-50 mt-2 max-w-2xl">
          Practical, project-first virtual internships built around real GitHub repositories and verifiable credentials.
        </p>
      </div>

      <div className="bg-gradient-to-br from-white to-cyan-50/40 border border-cyan-200 rounded-2xl p-6 md:p-8 space-y-5 shadow-sm">
        <p className="text-sm text-slate-700 leading-relaxed">
          Qorvexa Internships is a project-based virtual internship platform focused on practical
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
            { k: '62+ Tracks', v: 'Across 12 Tech Domains' },
            { k: '3 Milestones', v: 'Sequential GitHub Phases' },
            { k: 'QR + Barcode', v: 'Instant Public Verification' },
          ].map((stat) => (
            <div key={stat.k} className="bg-white border border-cyan-100 rounded-xl p-3.5 shadow-xs">
              <p className="font-bold text-sm text-[#0e2a33]">{stat.k}</p>
              <p className="text-xs text-slate-500">{stat.v}</p>
            </div>
          ))}
        </div>
        <div className="pt-2 flex flex-wrap gap-3 text-sm">
          <Link href="/internships" className="inline-flex items-center bg-cyan-600 text-white px-5 py-2.5 rounded-xl font-semibold hover:bg-cyan-700 shadow-xs">
            Explore Internships →
          </Link>
          <Link href="/verify" className="inline-flex items-center bg-white border border-cyan-200 text-cyan-800 px-5 py-2.5 rounded-xl font-semibold hover:bg-cyan-50">
            Verify a Certificate →
          </Link>
        </div>
      </div>
    </div>
  );
}
