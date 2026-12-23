import Breadcrumbs from '../../components/Breadcrumbs';
import { buildMetadata } from '../../lib/seo';
import VerifyClient from './VerifyClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }) {
  const sp = await searchParams;
  const hasCertParam = Boolean(sp?.cert && String(sp.cert).trim());

  return buildMetadata({
    title: 'Verify Certificate | Qorvexa Internships',
    description:
      'Verify the authenticity of any Qorvexa Internships certificate using its unique QRX serial number or QR code.',
    path: '/verify',
    // Privacy: noindex individual certificate result pages (?cert=...)
    noindex: hasCertParam,
  });
}

export default async function VerifyPage({ searchParams }) {
  const sp = await searchParams;
  const initialCert = sp?.cert ? String(sp.cert).trim() : '';

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <Breadcrumbs items={[{ label: 'Verify Certificate' }]} />
        <h1 className="text-2xl font-bold text-[#0e2a33] mb-1">Verify Certificate</h1>
        <p className="text-sm text-slate-600">
          Enter the Qorvexa certificate number (e.g. QRX-2026-000001) or scan the QR code on the
          PDF to check authenticity.
        </p>
      </div>
      <VerifyClient initialCert={initialCert} />
    </div>
  );
}
