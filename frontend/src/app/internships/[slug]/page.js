import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import Breadcrumbs from '../../../components/Breadcrumbs';
import { API_BASE } from '../../../lib/api';
import { buildMetadata, getSiteUrl } from '../../../lib/seo';
import { getCategoryImage } from '../../../lib/categoryImages';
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

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(courseJsonLd) }}
      />

      <Breadcrumbs
        items={[
          { label: 'Internships', href: '/internships' },
          { label: internship.title },
        ]}
      />

      <div className="bg-white border border-cyan-100 rounded-2xl overflow-hidden shadow-sm grid grid-cols-1 md:grid-cols-3">
        <div className="md:col-span-2 p-6 md:p-8 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold bg-cyan-50 text-cyan-800 border border-cyan-200 px-2.5 py-1 rounded-full">
              {internship.category}
            </span>
            <span className="text-xs bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full">
              {internship.level}
            </span>
            <span className="text-xs bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full">
              {internship.duration}
            </span>
          </div>

          <h1 className="text-2xl md:text-3xl font-bold text-[#0e2a33]">{internship.title}</h1>
          <p className="text-slate-600 text-sm leading-relaxed">{internship.description}</p>

          <EnrollButton internshipId={internship._id} slug={internship.slug} />
        </div>
        <div className="hidden md:flex items-center justify-center bg-gradient-to-br from-cyan-50 to-teal-50 border-l border-cyan-100 p-6">
          <img
            src={getCategoryImage(internship.category, internship.slug)}
            alt={`${internship.title} - ${internship.category}`}
            loading="lazy"
            className="w-full max-w-[260px] h-auto object-contain rounded-xl shadow-md"
          />
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-xl font-bold text-slate-900">3 Required Project Phases</h2>

        {internship.phases
          .slice()
          .sort((a, b) => a.phaseNumber - b.phaseNumber)
          .map((phase) => (
            <div key={phase.phaseNumber} className="bg-white border border-cyan-100 rounded-xl p-5 shadow-sm border-l-4 border-l-cyan-600">
              <p className="text-xs font-bold text-cyan-700 uppercase tracking-wide mb-1">
                Phase 0{phase.phaseNumber}
              </p>
              <h3 className="font-bold text-base text-slate-900 mb-1.5">{phase.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{phase.taskDescription}</p>
            </div>
          ))}
      </div>

      <div className="flex flex-wrap gap-4 text-sm pt-2">
        <Link href="/internships" className="text-cyan-700 font-medium hover:underline">
          ← Browse More Internships
        </Link>
        <Link href="/faq" className="text-cyan-700 font-medium hover:underline">
          Read Internship FAQ →
        </Link>
      </div>
    </div>
  );
}
