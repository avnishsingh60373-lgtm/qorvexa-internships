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
      <section className="bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white rounded-xl p-8 md:p-12 shadow-md border border-slate-800">
        <span className="inline-block text-xs font-semibold uppercase tracking-wider bg-blue-800/70 text-blue-100 border border-blue-700 px-3 py-1 rounded-full mb-4">
          Project-Based Virtual Internships
        </span>
        <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-4">
          Qorvexa Internships
        </h1>
        <p className="text-slate-200 max-w-2xl text-base md:text-lg leading-relaxed mb-8">
          Build real-world projects across {internshipsData.total || '50+'} technical and digital
          domains. Complete 3 sequential project phases with GitHub repositories and YouTube video
          demos, and earn a barcode &amp; QR-verified Certificate of Completion.
        </p>

        <div className="flex flex-wrap gap-3 mb-8">
          <Link
            href="/internships"
            className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold text-sm hover:bg-blue-500 shadow"
          >
            Browse Internships
          </Link>
          <Link
            href="/register"
            className="bg-white text-slate-900 px-6 py-3 rounded-lg font-semibold text-sm hover:bg-slate-100 shadow"
          >
            Student Register
          </Link>
          <Link
            href="/verify"
            className="border border-slate-600 bg-slate-800/60 text-white px-5 py-3 rounded-lg font-medium text-sm hover:bg-slate-800"
          >
            Verify Certificate
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-slate-800 text-sm">
          <div>
            <p className="text-2xl font-bold text-white">{internshipsData.total || '50+'}</p>
            <p className="text-slate-400">Active Internship Tracks</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-white">3 Phases</p>
            <p className="text-slate-400">Sequential GitHub &amp; YouTube Milestones</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-white">Rs {settingsData.feeInr ?? 59}</p>
            <p className="text-slate-400">Certification Fee (Only After Completion)</p>
          </div>
        </div>
      </section>

      {/* 3-Step Process */}
      <section className="space-y-4">
        <h2 className="text-2xl font-bold text-slate-900">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-blue-50 text-blue-700 font-bold text-sm mb-3">
              01
            </span>
            <h3 className="font-bold text-lg text-slate-900 mb-2">Enroll &amp; Build 3 Phases</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Phases unlock sequentially. Submit your public GitHub repository and YouTube video
              walkthrough for each phase.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-blue-50 text-blue-700 font-bold text-sm mb-3">
              02
            </span>
            <h3 className="font-bold text-lg text-slate-900 mb-2">Instant Online Payment</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              After passing all 3 phases, pay the certification fee (Rs {settingsData.feeInr ?? 59})
              securely via Razorpay (UPI, Cards, Netbanking).
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-blue-50 text-blue-700 font-bold text-sm mb-3">
              03
            </span>
            <h3 className="font-bold text-lg text-slate-900 mb-2">Verifiable PDF Certificate</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Once verified, download your PDF certificate with unique serial number, Code128
              barcode, QR verification link, and authorized signature.
            </p>
          </div>
        </div>
      </section>

      {/* Featured Internships */}
      {internshipsData.internships?.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-slate-900">Featured Internships</h2>
            <Link href="/internships" className="text-sm font-semibold text-blue-700 hover:underline">
              View all ({internshipsData.total}) →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {internshipsData.internships.map((item) => (
              <div
                key={item._id}
                className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-block text-xs font-semibold bg-blue-50 text-blue-800 px-2.5 py-1 rounded-md">
                      {item.category}
                    </span>
                    <span className="text-xs text-slate-500">
                      {item.level} • {item.duration}
                    </span>
                  </div>
                  <h3 className="font-bold text-base text-slate-900 mb-2">{item.title}</h3>
                  <p className="text-sm text-slate-600 line-clamp-3 mb-4 leading-relaxed">
                    {item.description}
                  </p>
                </div>
                <Link
                  href={`/internships/${item.slug}`}
                  className="inline-block text-center bg-slate-900 text-white text-sm font-medium py-2 px-4 rounded-lg hover:bg-slate-800"
                >
                  View 3 Phases &amp; Enroll →
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Resources Banner */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Guides &amp; Career Resources</h2>
          <p className="text-sm text-slate-600">
            Read beginner guides, project tips, and answers to common questions.
          </p>
        </div>
        <div className="flex gap-3 text-sm">
          <Link
            href="/blog"
            className="border border-slate-300 px-4 py-2 rounded-lg font-medium text-slate-800 hover:bg-slate-50"
          >
            Explore Blog
          </Link>
          <Link
            href="/faq"
            className="bg-blue-700 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-800"
          >
            Read FAQ
          </Link>
        </div>
      </section>
    </div>
  );
}
