import Breadcrumbs from '../../components/Breadcrumbs';
import { buildMetadata } from '../../lib/seo';

export async function generateMetadata() {
  return buildMetadata({
    title: 'Refund Policy | Qorvexa Internships',
    description:
      'Refund policy for Qorvexa Internships manual UPI certification fee and duplicate payment handling.',
    path: '/refund-policy',
  });
}

export default function RefundPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <Breadcrumbs items={[{ label: 'Refund Policy' }]} />
      <div className="bg-white border border-cyan-100 rounded-xl p-6 space-y-4 text-sm text-slate-700 shadow-xs">
        <h1 className="text-2xl font-bold text-[#0e2a33]">Refund Policy</h1>
        <p>
          Project enrollment and all 3 phase submissions on Qorvexa Internships are free. Payment is
          only requested after you have completed and passed all 3 project phases and wish to obtain
          your verified PDF certificate.
        </p>
        <p>
          If a duplicate or accidental UPI transfer occurs prior to certificate issuance, contact us
          via the Contact page with your 12-digit UTR and registered email for review. Once a
          certificate has been generated and issued, fees are non-refundable.
        </p>
      </div>
    </div>
  );
}
