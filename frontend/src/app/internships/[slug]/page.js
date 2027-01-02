import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import Breadcrumbs from '../../../components/Breadcrumbs';
import InternshipCardBanner, { getDomainTagClass } from '../../../components/InternshipCardBanner';
import { API_BASE } from '../../../lib/api';
import { buildMetadata, getSiteUrl } from '../../../lib/seo';
import EnrollButton from './EnrollButton';

export const revalidate = 30;

async function fetchInternship(slug) {
  try {
    const res = await fetch(`${API_BASE}/public/internships/${encodeURIComponent(slug)}`, {
      next: { revalidate: 30 },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const data = await fetchInternship(slug);
  if (!data || !data.internship) {
    return buildMetadata({
      title: 'Qorvexa Internships | Internship Details',
      description: 'Explore 3-phase project internship details on Qorvexa Internships.',
      path: `/internships/${slug}`,
    });
  }
  const item = data.internship;
  return buildMetadata({
    title: `Qorvexa Internships | ${item.title}`,
    description: item.description,
    path: `/internships/${item.slug}`,
  });
}

const PHASE_STYLES = [
  {
    ribbon: 'from-[#ff6b4a] via-[#f05a40] to-amber-500',
    badge: 'bg-gradient-to-br from-[#ff6b4a] to-[#e11d48] text-white',
    pill: 'bg-orange-50 text-[#d9482e] border-orange-200',
  },
  {
    ribbon: 'from-cyan-500 via-sky-500 to-blue-600',
    badge: 'bg-gradient-to-br from-cyan-500 to-blue-600 text-white',
    pill: 'bg-cyan-50 text-cyan-800 border-cyan-200',
  },
  {
    ribbon: 'from-emerald-500 via-teal-500 to-cyan-600',
    badge: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white',
    pill: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
];

export default async function InternshipDetailPage({ params }) {
  const { slug } = await params;
  const data = await fetchInternship(slug);

  if (!data) {
    notFound();
  }
  if (data.redirectToSlug) {
    permanentRedirect(`/internships/${data.redirectToSlug}`);
  }
  const internship = data.internship;
  if (!internship) {
    notFound();
  }

  const siteUrl = getSiteUrl();
  const courseJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: internship.title,
    description: internship.description,
    url: `${siteUrl}/internships/${internship.slug}`,
    provider: {
      '@type': 'Organization',
      name: 'Qorvexa Internships',
      sameAs: siteUrl,
    },
    educationalLevel: internship.level,
  };

  const sortedPhases = (internship.phases || [])
    .slice()
    .sort((a, b) => a.phaseNumber - b.phaseNumber);

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(courseJsonLd).replace(/</g, '\\u003c') }}
      />

      <Breadcrumbs
        items={[
          { label: 'Internships', href: '/internships' },
          { label: internship.title },
        ]}
      />

      {/* Dramatic Hero Card (No broken SVG images!) */}
      <section className="relative overflow-hidden rounded-3xl text-white shadow-2xl qrx-tidewell-hero qrx-iris-in-1">
        <div className="pointer-events-none absolute inset-0 qrx-fluted-glass qrx-glass-shimmer-1 opacity-75" />
        <div
          className="hidden sm:block pointer-events-none absolute -top-24 -right-16 w-72 h-72 rounded-full blur-3xl qrx-aura-2"
          style={{ background: 'radial-gradient(circle, rgba(240,90,64,0.45) 0%, transparent 70%)' }}
        />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-7 p-6 sm:p-9 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-xs font-bold border px-3 py-1 rounded-full ${getDomainTagClass(internship.category)}`}>
                {internship.category}
              </span>
              <span className="text-xs font-bold bg-white/15 border border-white/25 text-white px-3 py-1 rounded-full">
                {internship.level}
              </span>
              <span className="text-xs font-bold bg-white/15 border border-white/25 text-white px-3 py-1 rounded-full">
                {internship.duration}
              </span>
              <span className="text-xs font-bold bg-emerald-400/20 border border-emerald-300/40 text-emerald-100 px-3 py-1 rounded-full">
                Free Enroll
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight text-white">
              {internship.title}
            </h1>

            <p className="text-slate-100/90 text-sm sm:text-base leading-relaxed max-w-2xl">
              {internship.description}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <EnrollButton internshipId={internship._id} slug={internship.slug} />
              <Link
                href="/internships"
                className="qrx-btn-ghost-luxe px-5 py-3.5 rounded-xl text-sm font-bold"
              >
                ← All Tracks
              </Link>
            </div>
          </div>

          {/* Animated Domain Visual Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl overflow-hidden bg-white shadow-2xl border border-white/30 qrx-card-rise-3d-2">
              <InternshipCardBanner
                category={internship.category}
                title={internship.title}
                level={internship.level}
                duration={internship.duration}
                index={0}
              />
              <div className="p-4 space-y-2.5 text-xs text-[#0a1526]">
                {[
                  { icon: '📄', text: 'Instant Official Offer Letter PDF on enroll' },
                  { icon: '🎥', text: 'Hindi & English curated video guides' },
                  { icon: '🏅', text: 'QR & Barcode-verified Certificate' },
                ].map((row) => (
                  <div key={row.text} className="flex items-center gap-2.5 font-semibold">
                    <span className="w-6 h-6 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                      {row.icon}
                    </span>
                    <span>{row.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Highlights Strip */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Project Phases', value: `${sortedPhases.length} Milestones`, color: 'border-t-[#f05a40]' },
          { label: 'Format', value: '100% Virtual', color: 'border-t-cyan-500' },
          { label: 'Submission', value: 'GitHub Repos', color: 'border-t-indigo-500' },
          { label: 'Credential', value: 'QR-Verified PDF', color: 'border-t-emerald-500' },
        ].map((h, idx) => (
          <div
            key={h.label}
            className={`bg-white border border-slate-200 border-t-4 ${h.color} rounded-2xl p-4 shadow-sm qrx-card-interactive qrx-goal-card-lift-${idx + 1}`}
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">{h.label}</p>
            <p className="text-sm sm:text-base font-extrabold text-[#0a1526] mt-1">{h.value}</p>
          </div>
        ))}
      </section>

      {/* 3 Required Project Phases */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#d9482e]">
              Step-by-Step Curriculum
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0a1526]">
              3 Required Project Phases
            </h2>
          </div>
          <span className="text-xs font-bold bg-[#0a1526] text-white px-3.5 py-1.5 rounded-full">
            Sequential Unlock
          </span>
        </div>

        <div className="space-y-5">
          {sortedPhases.map((phase, idx) => {
            const st = PHASE_STYLES[idx % PHASE_STYLES.length];
            const hasHindi = Boolean(phase.youtubeUrlHindi);
            const hasEnglish = Boolean(phase.youtubeUrlEnglish);
            return (
              <div
                key={phase.phaseNumber}
                className={`qrx-dash-panel qrx-kinetic-rise-${idx + 2}`}
              >
                <div className={`h-1.5 w-full bg-gradient-to-r ${st.ribbon}`} />
                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5">
                      <span className={`shrink-0 w-11 h-11 rounded-2xl font-extrabold text-sm flex items-center justify-center shadow-md ${st.badge}`}>
                        0{phase.phaseNumber}
                      </span>
                      <div>
                        <span className={`inline-block text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${st.pill}`}>
                          Phase 0{phase.phaseNumber}
                        </span>
                        <h3 className="font-extrabold text-lg sm:text-xl text-[#0a1526] mt-1">
                          {phase.title}
                        </h3>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                      {hasHindi && (
                        <span className="bg-orange-50 text-[#d9482e] border border-orange-200 px-2.5 py-1 rounded-full">
                          🎥 Hindi Guide
                        </span>
                      )}
                      {hasEnglish && (
                        <span className="bg-cyan-50 text-cyan-800 border border-cyan-200 px-2.5 py-1 rounded-full">
                          🎥 English Guide
                        </span>
                      )}
                    </div>
                  </div>

                  {phase.question && (
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0a1526]">
                        Phase Question / Challenge
                      </p>
                      <p className="text-xs sm:text-sm text-[#0f172a] font-medium leading-relaxed">
                        {phase.question}
                      </p>
                    </div>
                  )}

                  <p className="text-sm text-slate-700 leading-relaxed">
                    {phase.taskDescription}
                  </p>

                  {phase.deliverables && (
                    <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-extrabold uppercase tracking-wider text-[#0a1526]">
                        Deliverable:
                      </span>
                      <span className="bg-emerald-50 text-emerald-900 border border-emerald-300 px-3 py-1 rounded-full font-semibold">
                        ✓ {phase.deliverables}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="relative overflow-hidden rounded-3xl p-6 sm:p-8 text-white shadow-xl qrx-tidewell-hero flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="pointer-events-none absolute inset-0 qrx-fluted-glass opacity-55" />
        <div className="relative space-y-1">
          <h2 className="text-xl sm:text-2xl font-extrabold text-white">
            Ready to start building?
          </h2>
          <p className="text-xs sm:text-sm text-slate-100">
            Enroll for free right now and unlock Phase 01 + your official Offer Letter PDF.
          </p>
        </div>
        <div className="relative flex flex-wrap items-center gap-3 shrink-0">
          <EnrollButton internshipId={internship._id} slug={internship.slug} label="Enroll Free Now" />
          <Link href="/faq" className="qrx-btn-ghost-luxe px-4 py-3.5 rounded-xl text-xs sm:text-sm font-bold">
            FAQ →
          </Link>
        </div>
      </section>
    </div>
  );
}
