import Link from 'next/link';
import { API_BASE } from '../lib/api';
import { buildMetadata, getSiteUrl } from '../lib/seo';
import IntroSplash from '../components/IntroSplash';
import InternshipCardBanner, { getDomainTagClass } from '../components/InternshipCardBanner';
import { MagneticButton } from '../components/MotionPrimitives';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  let trackLabel = '200+';
  let domainCount = 12;
  try {
    const res = await fetch(`${API_BASE}/public/settings`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(1200),
    });
    if (res.ok) {
      const data = await res.json();
      if (Number(data.totalInternships) > 0) {
        trackLabel = `${Math.floor(Number(data.totalInternships) / 10) * 10}+`;
      }
      if (Number(data.totalCategories) > 0) {
        domainCount = Number(data.totalCategories);
      }
    }
  } catch {}
  return buildMetadata({
    title: 'Qorvexa Internships | Project-Based Virtual Internships',
    description: `Complete 3 structured GitHub & YouTube project phases across ${trackLabel} tracks and ${domainCount} tech domains to earn a QR-verified completion certificate.`,
    path: '/',
  });
}

async function getInitialData() {
  try {
    const [internshipsRes, settingsRes, testimonialsRes] = await Promise.all([
      fetch(`${API_BASE}/public/internships?limit=6`, {
        next: { revalidate: 60 },
        signal: AbortSignal.timeout(3500),
      }),
      fetch(`${API_BASE}/public/settings`, {
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(1500),
      }),
      fetch(`${API_BASE}/public/testimonials`, {
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(1500),
      }).catch(() => null),
    ]);
    const internshipsData = internshipsRes.ok
      ? await internshipsRes.json()
      : { internships: [], total: 0, categories: [] };
    const settingsData = settingsRes.ok ? await settingsRes.json() : { feeInr: 59 };
    const testimonialsData =
      testimonialsRes && testimonialsRes.ok ? await testimonialsRes.json() : { testimonials: [] };
    return {
      internshipsData,
      settingsData,
      testimonials: Array.isArray(testimonialsData.testimonials)
        ? testimonialsData.testimonials
        : [],
    };
  } catch {
    return {
      internshipsData: { internships: [], total: 0, categories: [] },
      settingsData: { feeInr: 59 },
      testimonials: [],
    };
  }
}

export default async function HomePage() {
  const { internshipsData, settingsData, testimonials } = await getInitialData();
  const siteUrl = getSiteUrl();

  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: settingsData.siteTitle || 'Qorvexa Internships',
    url: siteUrl,
    ...(settingsData.contactEmail ? { email: settingsData.contactEmail } : {}),
    description:
      settingsData.defaultMetaDescription ||
      'Project-based virtual internships with 3 GitHub & YouTube phases and QR-verified certificates.',
  };

  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: settingsData.siteTitle || 'Qorvexa Internships',
    url: siteUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${siteUrl}/internships?search={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <div className="space-y-5 sm:space-y-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd).replace(/</g, '\\u003c') }}
      />

      <IntroSplash />

      {/* Tidewell-Inspired Midnight Navy + Coral + Fluted Glass Hero */}
      <section className="relative overflow-hidden bg-[#0a1526] text-white rounded-2xl sm:rounded-3xl p-4 sm:p-10 md:p-12 shadow-2xl border border-white/15 qrx-tidewell-hero qrx-fade-up">
        {/* Fluted Vertical Glass Texture */}
        <div className="pointer-events-none absolute inset-0 qrx-fluted-glass qrx-fluted-animate opacity-85" />
        {/* Animated Ambient Aura Orbs (desktop/tablet only for mobile GPU smoothness) */}
        <div
          className="hidden sm:block pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full blur-3xl qrx-aura-pulse"
          style={{ background: 'radial-gradient(circle, rgba(240,90,64,0.42) 0%, transparent 70%)' }}
        />
        <div
          className="hidden sm:block pointer-events-none absolute -bottom-24 left-12 w-64 h-64 rounded-full blur-3xl qrx-float-reverse"
          style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.22) 0%, transparent 70%)' }}
        />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-3 sm:space-y-5">
            <span className="inline-flex items-center gap-1.5 sm:gap-2 text-[9px] sm:text-xs font-semibold uppercase tracking-wider qrx-glass-pill text-slate-100 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full qrx-fade-down max-w-full">
              <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full shrink-0 bg-[#f05a40] qrx-dot-blink" />
              <span className="truncate">Project-Based Virtual Internships</span>
            </span>

            <h1 className="text-[1.6rem] leading-[1.12] sm:text-5xl md:text-6xl font-extrabold tracking-tight sm:leading-[1.05] text-white qrx-text-reveal">
              Internships that feel like real engineering.
            </h1>

            <p className="text-slate-200/90 max-w-xl text-xs sm:text-base md:text-lg leading-relaxed qrx-blur-reveal">
              Build 3 real GitHub project phases across{' '}
              {internshipsData.total > 0 ? `${internshipsData.total} ` : ''}tech tracks
              with Hindi &amp; English video guides, and earn a QR &amp; barcode-verified certificate.
            </p>

            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 sm:gap-4 pt-0.5 sm:pt-1 qrx-fade-up qrx-stagger-2">
              <MagneticButton className="w-full sm:w-auto">
                <Link
                  href="/internships"
                  className="qrx-btn-coral w-full sm:w-auto justify-center px-5 sm:px-6 py-2.5 sm:py-3 rounded-full font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 sm:gap-2"
                >
                  Browse Internships ↗
                </Link>
              </MagneticButton>
              <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
                <Link
                  href="/register"
                  className="qrx-glass-pill flex-1 sm:flex-initial text-center whitespace-nowrap text-white px-3.5 sm:px-5 py-2 sm:py-3 rounded-full font-semibold text-xs sm:text-sm hover:bg-white/15"
                >
                  Student Register
                </Link>
                <Link
                  href="/verify"
                  className="flex-1 sm:flex-initial text-center whitespace-nowrap text-xs sm:text-sm font-medium text-slate-200 hover:text-white underline-offset-4 hover:underline px-1.5 sm:px-2 py-1.5 sm:py-2"
                >
                  Verify Certificate →
                </Link>
              </div>
            </div>
          </div>

          {/* Floating Frosted Glass Card */}
          <div className="lg:col-span-5 qrx-slide-right">
            <div className="qrx-glass-card rounded-xl sm:rounded-2xl p-3.5 sm:p-6 space-y-2.5 sm:space-y-4 qrx-float-slow">
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2 sm:pb-3">
                <span className="text-[11px] sm:text-xs text-slate-300 flex items-center gap-1.5 min-w-0">
                  <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full shrink-0 bg-emerald-400 qrx-pulse-ring inline-block" />
                  <span className="truncate">Live Platform Snapshot</span>
                </span>
                <span className="shrink-0 text-[10px] sm:text-[11px] font-mono font-bold bg-white/10 text-slate-100 border border-white/15 px-2 sm:px-2.5 py-0.5 rounded-full">
                  QRX-2026
                </span>
              </div>

              <div className="space-y-2 sm:space-y-2.5">
                <div className="rounded-lg sm:rounded-xl bg-white/5 border border-white/10 p-2.5 sm:p-3.5 flex items-center justify-between gap-2 sm:gap-3 hover:bg-white/10 transition">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-white leading-snug">
                      {internshipsData.total > 0 ? `${internshipsData.total} Live Tech Tracks` : 'Live Tech Tracks'}
                    </p>
                    <p className="text-[10px] sm:text-[11px] text-slate-300 leading-snug mt-0.5">
                      Web, Python, Java, AI, Cloud, Cyber
                    </p>
                  </div>
                  <span className="shrink-0 whitespace-nowrap text-[10px] sm:text-[11px] font-semibold text-slate-100 bg-white/10 border border-white/10 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full">
                    Free Enroll
                  </span>
                </div>

                <div className="rounded-lg sm:rounded-xl bg-white/5 border border-white/10 p-2.5 sm:p-3.5 flex items-center justify-between gap-2 sm:gap-3 hover:bg-white/10 transition">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-white leading-snug">3 Sequential Phases</p>
                    <p className="text-[10px] sm:text-[11px] text-slate-300 leading-snug mt-0.5">
                      Hindi &amp; English Guides + GitHub
                    </p>
                  </div>
                  <span className="shrink-0 whitespace-nowrap text-[10px] sm:text-[11px] font-semibold text-slate-100 bg-white/10 border border-white/10 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full">
                    Auto-Inspect
                  </span>
                </div>
              </div>

              <div className="pt-0.5 sm:pt-1 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center justify-center gap-1 whitespace-nowrap bg-[#c93f26] text-white text-[10px] sm:text-xs font-bold px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full shadow-md qrx-badge-glow">
                  Rs {settingsData.feeInr ?? 59} Cert After Completion
                </span>
                <Link
                  href="/vault"
                  className="whitespace-nowrap text-[10px] sm:text-xs font-semibold text-slate-200 hover:text-white underline underline-offset-4"
                >
                  340d Streak = Free →
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom 5-Column Feature Strip (Tidewell Style) */}
        <div className="relative mt-4 sm:mt-10 pt-3.5 sm:pt-6 border-t border-white/15 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-4 text-[10px] sm:text-xs">
          {[
            { title: 'Instant Offer Letter', sub: 'Download PDF on enroll', active: true },
            { title: 'Hindi & English', sub: 'Curated video tutorials', active: false },
            { title: 'GitHub Portfolio', sub: '3 real-world project repos', active: false },
            { title: '340-Day Coin Vault', sub: '1 coin/day = free cert', active: false },
            { title: 'QR & Barcode Cert', sub: 'Publicly verifiable ID', active: false },
          ].map((feat, idx) => (
            <div
              key={feat.title}
              className={`pt-2 sm:pt-3 border-t-2 qrx-fade-up qrx-stagger-${idx + 1} ${
                feat.active
                  ? 'border-[#f05a40] text-white'
                  : 'border-transparent hover:border-[#f05a40]/70 text-slate-300 hover:text-white'
              } transition`}
            >
              <p className="font-semibold text-[11px] sm:text-xs leading-tight">{feat.title}</p>
              <p className="text-[10px] sm:text-[11px] text-slate-200 mt-0.5 leading-tight">{feat.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Popular Domains */}
      <section className="relative overflow-hidden bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-md space-y-3 sm:space-y-5 qrx-card-rise-3d-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#c93f26]">
              {(internshipsData.categories?.length || settingsData.totalCategories || '')} High-Demand Categories
            </p>
            <h2 className="text-lg sm:text-2xl font-extrabold text-[#0a1526]">Explore Tech Domains</h2>
          </div>
          <Link
            href="/internships"
            className="qrx-btn-coral-luxe px-3.5 sm:px-5 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1.5"
          >
            All Categories →
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 sm:gap-2.5">
          {[
            { name: 'Web Dev', dot: 'bg-orange-500' },
            { name: 'Python', dot: 'bg-amber-500' },
            { name: 'Java', dot: 'bg-red-500' },
            { name: 'C/DSA', dot: 'bg-sky-500' },
            { name: 'Data Science', dot: 'bg-teal-500' },
            { name: 'ML', dot: 'bg-purple-500' },
            { name: 'Flutter', dot: 'bg-cyan-500' },
            { name: 'Android', dot: 'bg-emerald-500' },
            { name: 'AWS/Cloud', dot: 'bg-blue-500' },
            { name: 'Cyber Security', dot: 'bg-green-600' },
            { name: 'UI/UX', dot: 'bg-pink-500' },
            { name: 'Digital Marketing', dot: 'bg-rose-500' },
          ].map((cat, idx) => (
            <Link
              key={cat.name}
              href={`/internships?category=${encodeURIComponent(cat.name)}`}
              className={`group flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-xl bg-slate-50 border border-slate-200/90 text-[#0a1526] text-[11px] sm:text-xs font-semibold hover:bg-[#0a1526] hover:text-white hover:border-[#0a1526] hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200 qrx-tilt-x-${(idx % 12) + 1}`}
            >
              <span className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full shrink-0 ${cat.dot} group-hover:scale-125 transition-transform`} />
              <span className="truncate">{cat.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Quick 3-Step Workflow */}
      <section aria-labelledby="how-it-works-heading" className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-5">
        <h2 id="how-it-works-heading" className="sr-only">How Qorvexa Internships Work</h2>
        {[
          {
            step: '01',
            title: 'Enroll & Get Offer Letter',
            desc: 'Pick any live internship track for free and download your official Offer Letter PDF immediately.',
            gradient: 'from-[#f05a40] to-amber-500',
          },
          {
            step: '02',
            title: 'Build 3 Project Phases',
            desc: 'Watch the Hindi or English tutorial videos and submit your public GitHub repository for each phase.',
            gradient: 'from-cyan-500 to-blue-600',
          },
          {
            step: '03',
            title: 'Earn Verified Certificate',
            desc: 'After passing all 3 phases, verify payment and download your QR & barcode-verified PDF certificate.',
            gradient: 'from-emerald-500 to-teal-600',
          },
        ].map((item, idx) => (
          <div
            key={item.step}
            className={`relative overflow-hidden bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm space-y-2 sm:space-y-3 qrx-card-interactive qrx-card-rise-3d-${idx + 2}`}
          >
            <div className={`h-1 sm:h-1.5 w-full absolute top-0 left-0 right-0 bg-gradient-to-r ${item.gradient}`} />
            <div className="flex items-center gap-2.5 sm:gap-3 pt-1">
              <span className={`inline-flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-gradient-to-br ${item.gradient} text-white text-xs sm:text-sm font-extrabold shadow-md`}>
                {item.step}
              </span>
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Step {item.step} • Milestone
              </span>
            </div>
            <h3 className="font-extrabold text-base sm:text-lg text-[#0a1526]">{item.title}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </section>

      {/* Featured Internships */}
      {internshipsData.internships?.length > 0 && (
        <section className="space-y-3 sm:space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-2 sm:gap-3">
            <div>
              <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#c93f26]">Hand-Picked Tracks</p>
              <h2 className="text-xl sm:text-3xl font-extrabold text-[#0a1526]">Featured Internships</h2>
            </div>
            <Link
              href="/internships"
              className="qrx-btn-navy-luxe px-3.5 sm:px-5 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1.5"
            >
              View all ({internshipsData.total}) →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {internshipsData.internships.map((item, idx) => (
              <div
                key={item._id}
                className={`group bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-md flex flex-col justify-between qrx-card-interactive qrx-card-rise-3d-${(idx % 6) + 1}`}
              >
                <div>
                  <InternshipCardBanner
                    category={item.category}
                    title={item.title}
                    level={item.level}
                    duration={item.duration}
                    index={idx}
                  />
                  <div className="p-3.5 sm:p-5 pb-2 sm:pb-3 space-y-2 sm:space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`inline-block text-[10px] sm:text-[11px] font-bold border px-2 sm:px-2.5 py-0.5 rounded-full ${getDomainTagClass(item.category)}`}>
                        {item.category}
                      </span>
                      <span className="text-[10px] sm:text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        Free Enroll
                      </span>
                    </div>
                    <h3 className="font-extrabold text-sm sm:text-base text-[#0a1526] leading-snug group-hover:text-[#e0482e] transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {item.description || 'Build 3 structured GitHub project phases with Hindi & English tutorials.'}
                    </p>
                  </div>
                </div>
                <div className="px-3.5 sm:px-5 pb-3.5 sm:pb-5 pt-1.5 sm:pt-2">
                  <Link
                    href={`/internships/${item.slug}`}
                    className="qrx-btn-navy-luxe inline-flex items-center justify-center gap-2 w-full text-xs sm:text-sm font-semibold py-2 sm:py-2.5 px-4 rounded-xl"
                  >
                    <span>View 3 Phases &amp; Enroll</span>
                    <span className="group-hover:translate-x-1 transition-transform">→</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Real Student Testimonials & Case Studies (hidden until real entries exist) */}
      {testimonials.length > 0 && (
        <section className="space-y-3 sm:space-y-5">
          <div>
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#c93f26]">
              Verified Student Outcomes
            </p>
            <h2 className="text-xl sm:text-3xl font-extrabold text-[#0a1526]">
              Real Student Stories &amp; Case Studies
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {testimonials.map((t) => (
              <article
                key={t._id}
                className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col justify-between gap-3 qrx-card-interactive"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-amber-500 text-xs tracking-wider">
                      <span className="sr-only">{t.rating || 5} out of 5 stars</span>
                      <span aria-hidden="true">{'★'.repeat(Math.max(1, Math.min(5, t.rating || 5)))}</span>
                    </span>
                    <span className="text-[10px] font-bold bg-orange-50 text-[#c93f26] border border-orange-200 px-2 py-0.5 rounded-full truncate">
                      {t.trackTitle}
                    </span>
                  </div>
                  <blockquote className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                    &ldquo;{t.quote}&rdquo;
                  </blockquote>
                  {t.caseStudySummary && (
                    <p className="text-[11px] sm:text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-2.5 leading-relaxed">
                      <strong className="text-[#0a1526]">Case Study:</strong> {t.caseStudySummary}
                    </p>
                  )}
                </div>
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-extrabold text-[#0a1526] truncate">{t.studentName}</p>
                    {t.roleOrCollege && (
                      <p className="text-[11px] text-slate-600 truncate">{t.roleOrCollege}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0 text-[11px] font-semibold">
                    {t.projectUrl && (
                      <a
                        href={t.projectUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#0e7490] hover:underline"
                      >
                        Project ↗
                      </a>
                    )}
                    {t.certificateCode && (
                      <Link
                        href={`/verify?code=${encodeURIComponent(t.certificateCode)}`}
                        className="text-[#c93f26] hover:underline"
                      >
                        Verify Cert
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Resources Banner */}
      <section className="qrx-tidewell-hero text-white rounded-2xl p-4 sm:p-6 shadow-md flex flex-wrap items-center justify-between gap-3 sm:gap-4 qrx-fade-up">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white">Need Guidance?</h2>
          <p className="text-xs sm:text-sm text-slate-200">Explore our tutorials, guides, and FAQs.</p>
        </div>
        <div className="flex gap-2.5 sm:gap-3 text-xs sm:text-sm">
          <Link
            href="/blog"
            className="qrx-glass-pill px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full font-medium text-white hover:bg-white/15"
          >
            Blog
          </Link>
          <Link
            href="/faq"
            className="qrx-btn-coral px-4 sm:px-5 py-1.5 sm:py-2 rounded-full font-semibold"
          >
            FAQ
          </Link>
        </div>
      </section>
    </div>
  );
}
