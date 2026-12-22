import Link from 'next/link';
import Breadcrumbs from '../../components/Breadcrumbs';
import { API_BASE } from '../../lib/api';
import { buildMetadata } from '../../lib/seo';
import InternshipsClient from './InternshipsClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  return buildMetadata({
    title: 'Browse 50+ Internships | Qorvexa Internships',
    description:
      'Explore 50+ project-based virtual internships in Web Dev, Python, Java, ML, Cloud, Cyber Security, and more.',
    path: '/internships',
  });
}

async function getInitialInternships() {
  try {
    const res = await fetch(`${API_BASE}/public/internships?limit=100`, { cache: 'no-store' });
    if (!res.ok) return { internships: [], categories: [] };
    return await res.json();
  } catch {
    return { internships: [], categories: [] };
  }
}

export default async function InternshipsPage() {
  const data = await getInitialInternships();

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumbs items={[{ label: 'Internships' }]} />
        <h1 className="text-2xl font-bold mb-1">All Internships</h1>
        <p className="text-sm text-slate-600">
          Choose an internship track. Every internship includes 3 sequential project phases.{' '}
          <Link href="/faq" className="text-blue-700 hover:underline">
            Questions? Read the FAQ
          </Link>
          .
        </p>
      </div>

      <InternshipsClient
        initialInternships={data.internships || []}
        categories={data.categories || []}
      />
    </div>
  );
}
