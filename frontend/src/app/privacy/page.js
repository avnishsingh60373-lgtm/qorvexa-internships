import Breadcrumbs from '../../components/Breadcrumbs';
import { buildMetadata } from '../../lib/seo';

export async function generateMetadata() {
  return buildMetadata({
    title: 'Qorvexa Internships | Privacy Policy',
    description:
      'Privacy policy for Qorvexa Internships covering student data, httpOnly cookies, and certificate verification privacy.',
    path: '/privacy',
  });
}

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <Breadcrumbs items={[{ label: 'Privacy Policy' }]} />
      <div className="bg-white border border-cyan-100 rounded-xl p-6 space-y-4 text-sm text-slate-700 shadow-xs">
        <h1 className="text-2xl font-bold text-[#0e2a33]">Privacy Policy</h1>
        <p>
          Qorvexa Internships collects only the information necessary to manage your student account,
          verify your email via OTP, track your internship project submissions, verify manual UPI
          payments, and issue verifiable certificates.
        </p>
        <p>
          Authentication tokens are stored in httpOnly cookies. Public certificate verification
          displays only the certificate number, student name, internship title, completed phases,
          issue date, and validity status.
        </p>
      </div>
    </div>
  );
}
