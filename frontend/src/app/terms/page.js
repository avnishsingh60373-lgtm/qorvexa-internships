import Breadcrumbs from '../../components/Breadcrumbs';
import { buildMetadata } from '../../lib/seo';

export async function generateMetadata() {
  return buildMetadata({
    title: 'Qorvexa Internships | Terms of Service',
    description:
      'Terms of Service for Qorvexa Internships covering project originality, UTR submissions, and certificate policies.',
    path: '/terms',
  });
}

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <Breadcrumbs items={[{ label: 'Terms of Service' }]} />
      <div className="bg-white border border-cyan-100 rounded-xl p-6 space-y-4 text-sm text-slate-700 shadow-xs">
        <h1 className="text-2xl font-bold text-[#0e2a33]">Terms of Service</h1>
        <p>
          By enrolling in Qorvexa Internships, you agree to submit only your own original project
          work via GitHub repositories and YouTube video demonstrations.
        </p>
        <p>
          Submitting fraudulent or duplicate UTR transaction IDs will result in payment rejection
          and may lead to revocation of issued certificates. Certificates found to be obtained
          through misrepresentation may be revoked by the administrator at any time.
        </p>
      </div>
    </div>
  );
}
