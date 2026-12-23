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
        className="text-white rounded-2xl p-8 md:p-12 shadow-md border border-cyan-500/40 qrx-fade-up"
        style={{ background: 'linear-gradient(135deg, #0e7490 0%, #0891b2 55%, #06b6d4 100%)' }}
      >
        <span className="inline-block text-xs font-semibold uppercase tracking-wider bg-white/20 text-white border border-white/30 px-3 py-1 rounded-full mb-4">
          Project-Based Virtual Internships
        </span>
        <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-3">
          Qorvexa Internships
        </h1>
        <p className="text-cyan-50 max-w-xl text-base md:text-lg mb-7">
          Complete 3 real project phases across {internshipsData.total || '50+'} tech domains and earn
          a QR &amp; barcode-verified certificate.
        </p>

        <div className="flex flex-wrap gap-3 mb-8">
          <Link
            href="/internships"
            className="bg-[#083344] text-white px-6 py-3 rounded-lg font-semibold text-sm hover:bg-[#0c4a6e] shadow"
          >
            Browse Internships
          </Link>
          <Link
            href="/register"
            className="bg-white text-cyan-900 px-6 py-3 rounded-lg font-semibold text-sm hover:bg-cyan-50 shadow"
          >
            Student Register
          </Link>
          <Link
            href="/verify"
            className="border border-white/40 bg-white/15 text-white px-5 py-3 rounded-lg font-medium text-sm hover:bg-white/25"
          >
            Verify Certificate
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-white/25 text-sm">
          <div>
            <p className="text-2xl font-bold text-white">{internshipsData.total || '50+'}</p>
            <p className="text-cyan-100">Active Internship Tracks</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-white">3 Phases</p>
            <p className="text-cyan-100">Sequential GitHub &amp; Video Milestones</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-white">Rs {settingsData.feeInr ?? 59}</p>
            <p className="text-cyan-100">Certification Fee (After Completion)</p>
          </div>
        </div>
      </section>

      {/* Featured Internships */}
      {internshipsData.internships?.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-slate-900">Featured Internships</h2>
            <Link href="/internships" className="text-sm font-semibold text-cyan-700 hover:underline">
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
                    src={getCategoryImage(item.category)}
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
