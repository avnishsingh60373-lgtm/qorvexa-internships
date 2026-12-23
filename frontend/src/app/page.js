import Link from 'next/link';
import { API_BASE } from '../lib/api';
import { buildMetadata, getSiteUrl } from '../lib/seo';
import IntroSplash from '../components/IntroSplash';
import { getCategoryImage } from '../lib/categoryImages';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  return buildMetadata({
    title: 'Qorvexa Internships | Project-Based Virtual Internships',
    description:
      'Complete 3 structured GitHub & YouTube project phases across 50+ domains and earn a QR-verified completion certificate.',
    path: '/',
  });
}

async function getInitialData() {
  try {
    const [internshipsRes, settingsRes] = await Promise.all([
      fetch(`${API_BASE}/public/internships?limit=6`, { next: { revalidate: 30 } }),
      fetch(`${API_BASE}/public/settings`, { next: { revalidate: 30 } }),
    ]);
    const internshipsData = internshipsRes.ok
      ? await internshipsRes.json()
      : { internships: [], total: 0, categories: [] };
    const settingsData = settingsRes.ok ? await settingsRes.json() : { feeInr: 59 };
    return { internshipsData, settingsData };
  } catch {
    return {
      internshipsData: { internships: [], total: 0, categories: [] },
      settingsData: { feeInr: 59 },
    };
  }
}

export default async function HomePage() {
  const { internshipsData, settingsData } = await getInitialData();
  const siteUrl = getSiteUrl();

  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: settingsData.siteTitle || 'Qorvexa Internships',
    url: siteUrl,
    email: settingsData.contactEmail || 'support@qorvexa.in',
    description:
      settingsData.defaultMetaDescription ||
      'Project-based virtual internships with 3 GitHub & YouTube phases and QR-verified certificates.',
  };

  return (
    <div className="space-y-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
      />

      <IntroSplash />

      {/* Hero Section */}
      <section
        className="relative overflow-hidden text-white rounded-2xl p-8 md:p-10 shadow-lg border border-cyan-500/40 qrx-fade-up"
        style={{ background: 'linear-gradient(135deg, #083344 0%, #0e7490 50%, #06b6d4 100%)' }}
      >
        <div className="pointer-events-none absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-20 right-24 w-48 h-48 rounded-full bg-teal-300/15" />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <span className="inline-block text-xs font-semibold uppercase tracking-wider bg-white/15 text-cyan-50 border border-white/30 px-3 py-1 rounded-full mb-4">
              Project-Based Virtual Internships
            </span>
            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-3">
              Qorvexa Internships
            </h1>
            <p className="text-cyan-50 max-w-xl text-base md:text-lg mb-7 leading-relaxed">
              Complete 3 real project phases across {internshipsData.total || '50+'} tech domains and earn
              a QR &amp; barcode-verified certificate.
            </p>

            <div className="flex flex-wrap gap-3 mb-8">
              <Link
                href="/internships"
                className="bg-[#083344] text-white px-6 py-3 rounded-xl font-semibold text-sm hover:bg-[#0c4a6e] shadow-md border border-cyan-400/30"
              >
                Browse Internships →
              </Link>
              <Link
                href="/register"
                className="bg-white text-cyan-900 px-6 py-3 rounded-xl font-semibold text-sm hover:bg-cyan-50 shadow-md"
              >
                Student Register
              </Link>
              <Link
                href="/verify"
                className="border border-white/40 bg-white/15 text-white px-5 py-3 rounded-xl font-medium text-sm hover:bg-white/25"
              >
                Verify Certificate
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/20 text-sm">
              <div>
                <p className="text-2xl md:text-3xl font-extrabold text-white">{internshipsData.total || '50+'}</p>
                <p className="text-xs text-cyan-100 mt-0.5">Active Tracks</p>
              </div>
              <div>
                <p className="text-2xl md:text-3xl font-extrabold text-white">3 Phases</p>
                <p className="text-xs text-cyan-100 mt-0.5">Sequential Milestones</p>
              </div>
              <div>
                <p className="text-2xl md:text-3xl font-extrabold text-white">Rs {settingsData.feeInr ?? 59}</p>
                <p className="text-xs text-cyan-100 mt-0.5">Fee After Completion</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white/95 text-[#0e2a33] rounded-2xl p-6 shadow-xl border border-cyan-200 space-y-4">
              <div className="flex items-center justify-between border-b border-cyan-100 pb-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-700">
                    Verified Credentials
                  </p>
                  <p className="text-base font-extrabold text-[#0e2a33]">What You Earn</p>
                </div>
                <span className="text-xs font-mono font-bold bg-cyan-50 text-cyan-800 border border-cyan-200 px-2.5 py-1 rounded-full">
                  QRX-2026
                </span>
              </div>

              <ul className="space-y-2.5 text-sm">
                {[
                  { title: 'Instant Offer Letter PDF', desc: 'Download right after enrolling in any track' },
                  { title: 'Hindi & English Video Guides', desc: 'Guided tutorials for every single phase' },
                  { title: 'GitHub Portfolio Projects', desc: '3 real-world milestones verified by repo URL' },
                  { title: 'QR & Barcode Certificate', desc: 'Publicly verifiable authenticity & signature' },
                ].map((feat) => (
                  <li key={feat.title} className="flex items-start gap-2.5">
                    <span className="mt-0.5 shrink-0 w-5 h-5 rounded-full bg-cyan-600 text-white text-xs font-bold flex items-center justify-center">
                      ✓
                    </span>
                    <div>
                      <p className="font-semibold text-xs text-[#0e2a33]">{feat.title}</p>
                      <p className="text-[11px] text-slate-500">{feat.desc}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Domains */}
      <section className="bg-gradient-to-r from-white via-cyan-50/60 to-teal-50/60 border border-cyan-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-700">12 Categories</p>
            <h2 className="text-xl font-bold text-[#0e2a33]">Explore Tech Domains</h2>
          </div>
          <Link
            href="/internships"
            className="bg-cyan-600 text-white px-4 py-1.5 rounded-full text-xs font-semibold hover:bg-cyan-700 shadow-xs"
          >
            All Categories →
          </Link>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            'Web Dev',
            'Python',
            'Java',
            'C/DSA',
            'Data Science',
            'ML',
            'Flutter',
            'Android',
            'AWS/Cloud',
            'Cyber Security',
            'UI/UX',
            'Digital Marketing',
          ].map((cat) => (
            <Link
              key={cat}
              href={`/internships?category=${encodeURIComponent(cat)}`}
              className="px-3.5 py-1.5 rounded-full bg-white border border-cyan-200 text-cyan-900 text-xs font-semibold hover:bg-cyan-600 hover:text-white hover:border-cyan-600 shadow-xs"
            >
              {cat}
            </Link>
          ))}
        </div>
      </section>

      {/* Quick 3-Step Workflow */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[
          {
            step: '01',
            title: 'Enroll & Get Offer Letter',
            desc: 'Pick any of the 62 tracks for free and download your official Offer Letter PDF immediately.',
          },
          {
            step: '02',
            title: 'Build 3 Project Phases',
            desc: 'Watch the Hindi or English tutorial videos and submit your public GitHub repository for each phase.',
          },
          {
            step: '03',
            title: 'Earn Verified Certificate',
            desc: 'After passing all 3 phases, verify payment and download your QR & barcode-verified PDF certificate.',
          },
        ].map((item) => (
          <div
            key={item.step}
            className="bg-gradient-to-b from-white to-cyan-50/50 border border-cyan-200 border-t-4 border-t-cyan-600 rounded-2xl p-6 shadow-sm space-y-2.5"
          >
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-600 to-teal-500 text-white text-xs font-extrabold shadow-xs">
                {item.step}
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-700">
                Milestone
              </span>
            </div>
            <h3 className="font-bold text-lg text-[#0e2a33]">{item.title}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </section>

      {/* Featured Internships */}
      {internshipsData.internships?.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-[#0e2a33]">Featured Internships</h2>
            <Link
              href="/internships"
              className="bg-cyan-50 border border-cyan-200 text-cyan-800 px-3.5 py-1.5 rounded-lg text-sm font-semibold hover:bg-cyan-100"
            >
              View all ({internshipsData.total}) →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {internshipsData.internships.map((item) => (
              <div
                key={item._id}
                className="bg-white border border-cyan-100 rounded-xl overflow-hidden shadow-sm flex flex-col justify-between"
              >
                <div>
                  <img
                    src={getCategoryImage(item.category, item.slug)}
                    alt={`${item.title} - ${item.category} Internship`}
                    loading="lazy"
                    className="w-full h-36 object-cover"
                  />
                  <div className="p-5 pb-3">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="inline-block text-xs font-semibold bg-cyan-50 text-cyan-800 px-2.5 py-1 rounded-md">
                        {item.category}
                      </span>
                      <span className="text-xs text-slate-500">
                        {item.level} • {item.duration}
                      </span>
                    </div>
                    <h3 className="font-bold text-base text-slate-900">{item.title}</h3>
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <Link
                    href={`/internships/${item.slug}`}
                    className="inline-block w-full text-center bg-cyan-700 text-white text-sm font-medium py-2 px-4 rounded-lg hover:bg-cyan-800"
                  >
                    View 3 Phases &amp; Enroll →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Resources Banner */}
      <section className="bg-cyan-50 border border-cyan-200 rounded-xl p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Need Guidance?</h2>
          <p className="text-sm text-slate-600">Explore our tutorials, guides, and FAQs.</p>
        </div>
        <div className="flex gap-3 text-sm">
          <Link
            href="/blog"
            className="bg-white border border-cyan-200 px-4 py-2 rounded-lg font-medium text-cyan-900 hover:bg-cyan-50"
          >
            Blog
          </Link>
          <Link
            href="/faq"
            className="bg-cyan-700 text-white px-4 py-2 rounded-lg font-medium hover:bg-cyan-800"
          >
            FAQ
          </Link>
        </div>
      </section>
    </div>
  );
}
