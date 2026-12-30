import Link from 'next/link';
import Breadcrumbs from '../../components/Breadcrumbs';
import { buildMetadata } from '../../lib/seo';

export async function generateMetadata() {
  return buildMetadata({
    title: 'Qorvexa Internships | Third-Party Licenses & SDK Audit',
    description:
      'Open-source icon, font, and third-party SDK attributions and licenses used by Qorvexa Internships.',
    path: '/licenses',
  });
}

export default function LicensesPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Breadcrumbs items={[{ label: 'Licenses & Attributions' }]} />

      <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 space-y-6 text-sm text-slate-700 shadow-sm">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold text-[#0a1526]">Third-Party Licenses &amp; SDK Audit</h1>
          <p className="text-slate-600">
            Transparent disclosure of all open-source assets, fonts, and external services used on Qorvexa.
          </p>
        </div>

        <section className="space-y-2">
          <h2 className="text-base font-extrabold text-[#0a1526]">Icons &amp; Brand Marks</h2>
          <ul className="list-disc list-inside space-y-1.5">
            <li><strong>Devicon</strong> (MIT License) — Technology icons served via jsDelivr CDN. Trademarks belong to their respective owners.</li>
            <li><strong>Simple Icons</strong> (CC0 1.0 Universal) — Technology SVG marks. Used strictly to identify educational project topics; no endorsement implied.</li>
            <li><strong>Lucide Icons</strong> (ISC License) — Clean UI interface icons.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-extrabold text-[#0a1526]">Typography</h2>
          <ul className="list-disc list-inside space-y-1">
            <li><strong>Plus Jakarta Sans &amp; Space Grotesk</strong> (SIL Open Font License 1.1) — Loaded via <code>next/font/google</code>.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-extrabold text-[#0a1526]">External SDKs &amp; Services</h2>
          <ul className="list-disc list-inside space-y-1.5">
            <li><strong>Razorpay Checkout SDK</strong> (loaded only when online checkout is enabled and triggered by user click on the payment page).</li>
            <li><strong>YouTube Embeds</strong> — Embedded educational tutorial videos linked within internship project phases.</li>
            <li><strong>GitHub REST API</strong> — Server-side public repository verification only (with circuit breaker and 5s timeout).</li>
            <li><strong>Zero Ad/Tracking SDKs:</strong> No Google Analytics, Facebook/Meta Pixel, Hotjar, or third-party data brokers are installed.</li>
          </ul>
        </section>

        <p className="text-xs text-slate-600 pt-2 border-t border-slate-200">
          Questions about licensing or trademark attribution? Contact us via the{' '}
          <Link href="/contact" className="text-cyan-800 font-semibold underline">
            Contact Page
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
