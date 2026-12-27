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

      {/* Tidewell-Inspired Midnight Navy + Coral + Fluted Glass Hero */}
      <section className="relative overflow-hidden text-white rounded-3xl p-7 sm:p-10 md:p-12 shadow-2xl border border-white/15 qrx-tidewell-hero qrx-fade-up">
        {/* Fluted Vertical Glass Texture */}
        <div className="pointer-events-none absolute inset-0 qrx-fluted-glass qrx-fluted-animate opacity-85" />
        {/* Animated Ambient Aura Orbs */}
        <div
          className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full blur-3xl qrx-aura-pulse"
          style={{ background: 'radial-gradient(circle, rgba(240,90,64,0.42) 0%, transparent 70%)' }}
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-12 w-64 h-64 rounded-full blur-3xl qrx-float-reverse"
          style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.22) 0%, transparent 70%)' }}
        />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider qrx-glass-pill text-slate-100 px-3.5 py-1.5 rounded-full qrx-fade-down">
              <span className="w-2 h-2 rounded-full bg-[#f05a40] qrx-dot-blink" />
              Project-Based Virtual Internships
            </span>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.05] text-white qrx-text-reveal">
              Internships that feel like real engineering.
            </h1>

            <p className="text-slate-200/90 max-w-xl text-base md:text-lg leading-relaxed qrx-blur-reveal">
              Build 3 real GitHub project phases across {internshipsData.total || '60+'} tech tracks
              with Hindi &amp; English video guides, and earn a QR &amp; barcode-verified certificate.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1 qrx-fade-up qrx-stagger-2">
              <Link
                href="/internships"
                className="qrx-btn-coral px-6 py-3 rounded-full font-semibold text-sm inline-flex items-center gap-2"
              >
                Browse Internships ↗
              </Link>
              <Link
                href="/register"
                className="qrx-glass-pill text-white px-5 py-3 rounded-full font-semibold text-sm hover:bg-white/15"
              >
                Student Register
              </Link>
              <Link
                href="/verify"
                className="text-sm font-medium text-slate-200 hover:text-white underline-offset-4 hover:underline px-2 py-2"
              >
                Verify Certificate →
              </Link>
            </div>
          </div>

          {/* Floating Frosted Glass Card */}
          <div className="lg:col-span-5 qrx-slide-right">
            <div className="qrx-glass-card rounded-2xl p-5 sm:p-6 space-y-4 qrx-float-slow">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="text-xs text-slate-300 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 qrx-pulse-ring inline-block" />
                  Live Platform Snapshot
                </span>
                <span className="text-[11px] font-mono font-bold bg-white/10 text-slate-100 border border-white/15 px-2.5 py-0.5 rounded-full">
                  QRX-2026
                </span>
              </div>

              <div className="space-y-2.5">
                <div className="rounded-xl bg-white/5 border border-white/10 p-3.5 flex items-center justify-between hover:bg-white/10 transition">
                  <div>
                    <p className="text-sm font-bold text-white">{internshipsData.total || '62'} Tech Tracks</p>
                    <p className="text-[11px] text-slate-300">Web, Python, Java, AI, Cloud, Cyber</p>
                  </div>
                  <span className="text-xs font-semibold text-slate-200 bg-white/10 px-2.5 py-1 rounded-full">
                    Free Enroll
                  </span>
                </div>

                <div className="rounded-xl bg-white/5 border border-white/10 p-3.5 flex items-center justify-between hover:bg-white/10 transition">
                  <div>
                    <p className="text-sm font-bold text-white">3 Sequential Phases</p>
                    <p className="text-[11px] text-slate-300">Hindi &amp; English Guides + GitHub</p>
                  </div>
                  <span className="text-xs font-semibold text-slate-200 bg-white/10 px-2.5 py-1 rounded-full">
                    Auto-Inspect
                  </span>
                </div>
              </div>

              <div className="pt-1 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 bg-[#f05a40] text-white text-xs font-bold px-3.5 py-1.5 rounded-full shadow-md qrx-badge-glow">
                  Rs {settingsData.feeInr ?? 59} Cert After Completion
                </span>
                <Link href="/vault" className="text-xs font-semibold text-slate-200 hover:text-white underline">
                  340d Streak = Free →
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom 5-Column Feature Strip (Tidewell Style) */}
        <div className="relative mt-10 pt-6 border-t border-white/15 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 text-xs">
          {[
            { title: 'Instant Offer Letter', sub: 'Download PDF on enroll', active: true },
            { title: 'Hindi & English', sub: 'Curated video tutorials', active: false },
            { title: 'GitHub Portfolio', sub: '3 real-world project repos', active: false },
            { title: '340-Day Coin Vault', sub: '1 coin/day = free cert', active: false },
            { title: 'QR & Barcode Cert', sub: 'Publicly verifiable ID', active: false },
          ].map((feat, idx) => (
            <div
              key={feat.title}
              className={`pt-3 border-t-2 qrx-fade-up qrx-stagger-${idx + 1} ${
                feat.active
                  ? 'border-[#f05a40] text-white'
                  : 'border-transparent hover:border-[#f05a40]/70 text-slate-300 hover:text-white'
              } transition`}
            >
              <p className="font-semibold text-xs">{feat.title}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">{feat.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Popular Domains */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-sm space-y-4 qrx-fade-up">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#f05a40]">12 Categories</p>
            <h2 className="text-xl font-bold text-[#0a1526]">Explore Tech Domains</h2>
          </div>
          <Link
            href="/internships"
            className="qrx-btn-coral px-4 py-1.5 rounded-full text-xs font-semibold"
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
              className="px-3.5 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-[#0a1526] text-xs font-semibold hover:bg-[#0a1526] hover:text-white hover:border-[#0a1526] shadow-xs"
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
        ].map((item, idx) => (
          <div
            key={item.step}
            className={`bg-white border border-slate-200 border-t-4 border-t-[#f05a40] rounded-2xl p-6 shadow-sm space-y-2.5 qrx-card-interactive qrx-fade-up qrx-stagger-${idx + 1}`}
          >
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#0a1526] text-white text-xs font-extrabold shadow-xs">
                {item.step}
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#f05a40]">
                Milestone
              </span>
            </div>
            <h3 className="font-bold text-lg text-[#0a1526]">{item.title}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </section>

      {/* Featured Internships */}
      {internshipsData.internships?.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-[#0a1526]">Featured Internships</h2>
            <Link
              href="/internships"
              className="bg-[#0a1526] text-white px-4 py-1.5 rounded-full text-xs font-semibold hover:bg-[#132944]"
            >
              View all ({internshipsData.total}) →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {internshipsData.internships.map((item, idx) => (
              <div
                key={item._id}
                className={`bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col justify-between qrx-card-interactive qrx-fade-up qrx-stagger-${(idx % 6) + 1}`}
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
                      <span className="inline-block text-xs font-semibold bg-orange-50 text-[#e0482e] border border-orange-200 px-2.5 py-0.5 rounded-full">
                        {item.category}
                      </span>
                      <span className="text-xs text-slate-500">
                        {item.level} • {item.duration}
                      </span>
                    </div>
                    <h3 className="font-bold text-base text-[#0a1526]">{item.title}</h3>
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <Link
                    href={`/internships/${item.slug}`}
                    className="inline-block w-full text-center bg-[#0a1526] text-white text-sm font-medium py-2.5 px-4 rounded-xl hover:bg-[#f05a40]"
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
      <section className="qrx-tidewell-hero text-white rounded-2xl p-6 shadow-md flex flex-wrap items-center justify-between gap-4 qrx-fade-up">
        <div>
          <h2 className="text-lg font-bold text-white">Need Guidance?</h2>
          <p className="text-sm text-slate-200">Explore our tutorials, guides, and FAQs.</p>
        </div>
        <div className="flex gap-3 text-sm">
          <Link
            href="/blog"
            className="qrx-glass-pill px-4 py-2 rounded-full font-medium text-white hover:bg-white/15"
          >
            Blog
          </Link>
          <Link
            href="/faq"
            className="qrx-btn-coral px-5 py-2 rounded-full font-semibold"
          >
            FAQ
          </Link>
        </div>
      </section>
    </div>
  );
}
