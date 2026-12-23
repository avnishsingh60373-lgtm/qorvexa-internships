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
    <div className="max-w-3xl mx-auto space-y-4">
      <Breadcrumbs items={[{ label: 'About' }]} />
      <div className="bg-white border border-cyan-100 rounded-xl p-6 space-y-4 shadow-xs">
        <h1 className="text-2xl font-bold text-[#0e2a33]">About Qorvexa Internships</h1>
        <p className="text-sm text-slate-700 leading-relaxed">
          Qorvexa Internships is a project-based virtual internship platform focused on practical
          engineering and digital execution. Instead of passive video lectures, every internship
          requires students to build 3 structured project phases, publish their source code on
          GitHub, and demonstrate their working solution via YouTube walkthroughs.
        </p>
        <p className="text-sm text-slate-700 leading-relaxed">
          Every issued certificate carries a unique serial number, Code128 barcode, QR verification
          link, and authorized signature, and can be verified publicly at any time.
        </p>
        <div className="pt-2 flex flex-wrap gap-3 text-sm">
          <Link href="/internships" className="inline-flex items-center bg-cyan-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-cyan-700 shadow-xs">
            Explore Internships →
          </Link>
          <Link href="/verify" className="inline-flex items-center bg-cyan-50 border border-cyan-200 text-cyan-800 px-4 py-2 rounded-lg font-medium hover:bg-cyan-100">
            Verify a Certificate →
          </Link>
        </div>
      </div>
    </div>
  );
}
