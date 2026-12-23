import Link from 'next/link';
import { API_BASE } from '../lib/api';
import { buildMetadata, getSiteUrl } from '../lib/seo';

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
      fetch(`${API_BASE}/public/internships?limit=6`, { cache: 'no-store' }),
      fetch(`${API_BASE}/public/settings`, { cache: 'no-store' }),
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

      {/* Hero Section */}
      <section
        className="text-white rounded-2xl p-8 md:p-12 shadow-md border border-[#6e818a]"
        style={{ background: 'linear-gradient(180deg, #3e4b51 0%, #596b73 55%, #798f98 100%)' }}
      >
        <span className="inline-block text-xs font-semibold uppercase tracking-wider bg-white/15 text-white border border-white/25 px-3 py-1 rounded-full mb-4">
          Project-Based Virtual Internships
        </span>
        <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-3">
          Qorvexa Internships
        </h1>
        <p className="text-slate-100 max-w-xl text-base md:text-lg mb-7">
          Complete 3 real project phases across {internshipsData.total || '50+'} tech domains and earn
          a QR &amp; barcode-verified certificate.
        </p>

        <div className="flex flex-wrap gap-3 mb-8">
          <Link
            href="/internships"
            className="bg-[#2c363b] text-white px-6 py-3 rounded-lg font-semibold text-sm hover:bg-[#1f272b] shadow"
          >
            Browse Internships
          </Link>
          <Link
            href="/register"
            className="bg-white text-[#2c363b] px-6 py-3 rounded-lg font-semibold text-sm hover:bg-slate-100 shadow"
          >
            Student Register
          </Link>
          <Link
            href="/verify"
            className="border border-white/40 bg-white/10 text-white px-5 py-3 rounded-lg font-medium text-sm hover:bg-white/20"
          >
            Verify Certificate
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-white/20 text-sm">
          <div>
            <p className="text-2xl font-bold text-white">{internshipsData.total || '50+'}</p>
            <p className="text-slate-200">Active Internship Tracks</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-white">3 Phases</p>
            <p className="text-slate-200">Sequential GitHub &amp; Video Milestones</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-white">Rs {settingsData.feeInr ?? 59}</p>
            <p className="text-slate-200">Certification Fee (After Completion)</p>
          </div>
        </div>
      </section>

      {/* Featured Internships */}
      {internshipsData.internships?.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-[#1e292e]">Featured Internships</h2>
            <Link href="/internships" className="text-sm font-semibold text-[#455359] hover:underline">
              View all ({internshipsData.total}) →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {internshipsData.internships.map((item) => (
              <div
                key={item._id}
                className="bg-white border border-[#cddbe1] rounded-xl p-6 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-block text-xs font-semibold bg-[#e6eef1] text-[#354045] px-2.5 py-1 rounded-md">
                      {item.category}
                    </span>
                    <span className="text-xs text-slate-500">
                      {item.level} • {item.duration}
                    </span>
                  </div>
                  <h3 className="font-bold text-base text-[#1e292e] mb-2">{item.title}</h3>
                  <p className="text-sm text-slate-600 line-clamp-3 mb-4 leading-relaxed">
                    {item.description}
                  </p>
                </div>
                <Link
                  href={`/internships/${item.slug}`}
                  className="inline-block text-center bg-[#455359] text-white text-sm font-medium py-2 px-4 rounded-lg hover:bg-[#354045]"
                >
                  View 3 Phases &amp; Enroll →
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Resources Banner */}
      <section className="bg-[#e8eff2] border border-[#c3d3da] rounded-xl p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1e292e]">Need Guidance?</h2>
          <p className="text-sm text-slate-600">Explore our tutorials, guides, and FAQs.</p>
        </div>
        <div className="flex gap-3 text-sm">
          <Link
            href="/blog"
            className="bg-white border border-[#b4c7cf] px-4 py-2 rounded-lg font-medium text-[#2c363b] hover:bg-slate-50"
          >
            Blog
          </Link>
          <Link
            href="/faq"
            className="bg-[#455359] text-white px-4 py-2 rounded-lg font-medium hover:bg-[#354045]"
          >
            FAQ
          </Link>
        </div>
      </section>
    </div>
  );
}
