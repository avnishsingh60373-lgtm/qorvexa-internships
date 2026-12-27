import Breadcrumbs from '../../components/Breadcrumbs';
import { buildMetadata } from '../../lib/seo';
import VerifyClient from './VerifyClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }) {
  const sp = await searchParams;
  const hasCertParam = Boolean(sp?.cert && String(sp.cert).trim());

  return buildMetadata({
    title: 'Qorvexa Internships | Verify Certificate',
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
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <Breadcrumbs items={[{ label: 'Verify Certificate' }]} />
        <div className="relative overflow-hidden text-white rounded-2xl p-7 shadow-xl border border-white/15 qrx-tidewell-hero qrx-ent-fade-up">
          <div className="pointer-events-none absolute inset-0 qrx-fluted-glass qrx-fluted-flow-1 opacity-80" />
          <div className="relative">
            <span className="inline-block text-xs font-semibold uppercase tracking-wider qrx-glass-pill text-slate-100 px-3 py-1 rounded-full mb-3">
              Public Authenticity Check
            </span>
            <h1 className="text-2xl md:text-3xl font-extrabold qrx-text-track-1">Verify Certificate</h1>
            <p className="text-sm text-slate-200 mt-1.5 max-w-xl">
              Enter the Qorvexa certificate number (e.g. QRX-2026-000001) or scan the QR code on the
              PDF to check authenticity.
            </p>
          </div>
        </div>
      </div>
      <VerifyClient initialCert={initialCert} />
    </div>
  );
}
