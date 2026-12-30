import Link from 'next/link';
import Breadcrumbs from '../../components/Breadcrumbs';
import { buildMetadata } from '../../lib/seo';

export async function generateMetadata() {
  return buildMetadata({
    title: 'Qorvexa Internships | Refund Policy',
    description:
      'Transparent refund policy for Qorvexa Internships certificate fees, duplicate payments, and failed transactions.',
    path: '/refund-policy',
  });
}

export default function RefundPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Breadcrumbs items={[{ label: 'Refund Policy' }]} />

      <div className="relative overflow-hidden text-white rounded-2xl p-8 shadow-xl border border-white/15 qrx-tidewell-hero">
        <div className="pointer-events-none absolute inset-0 qrx-fluted-glass opacity-80" />
        <div className="relative space-y-2">
          <span className="inline-block text-xs font-semibold uppercase tracking-wider qrx-glass-pill text-slate-100 px-3 py-1 rounded-full">
            Last Updated: 30 December 2026
          </span>
          <h1 className="text-3xl font-extrabold">Refund Policy</h1>
          <p className="text-sm text-slate-200 max-w-2xl">
            Honest, upfront pricing — no auto-renewals, no hidden charges.
          </p>
        </div>
      </div>

      <article className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 space-y-5 text-sm text-slate-700 leading-relaxed shadow-sm">
        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-[#0a1526]">1. What Is Free</h2>
          <p>
            Registration, internship enrollment, tutorial resources, offer letters, and all 3 project phase submissions are <strong>100% free</strong>. You only pay the clearly displayed certificate fee after passing all 3 phases if you choose to receive a QR-verified PDF certificate.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-[#0a1526]">2. Eligible Refunds</h2>
          <ul className="list-disc list-inside space-y-1">
            <li><strong>Duplicate Payments:</strong> If you were charged twice for the same enrollment, the extra payment is fully refunded.</li>
            <li><strong>Failed / Pending Deduction Without Certificate:</strong> If money was deducted via UPI or Razorpay and no certificate was issued, you may request a full refund or manual verification.</li>
            <li><strong>Technical Inability to Issue:</strong> If Qorvexa cannot issue your verified certificate due to a platform issue, you receive a full refund.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-[#0a1526]">3. Non-Refundable Cases</h2>
          <p>
            Once a verified digital PDF certificate has been generated and delivered, the certification fee is non-refundable (except for duplicate charges or verified billing errors). Certificates linked to refunded transactions are revoked publicly.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-[#0a1526]">4. How to Request a Refund</h2>
          <p>
            Reach out via our{' '}
            <Link href="/contact" className="text-cyan-800 font-semibold underline">
              Contact Page
            </Link>{' '}
            within <strong>7 days</strong> of payment with your registered email address, internship title, and 12-digit UTR or Razorpay Payment ID. Verified refunds are processed within <strong>5–7 business days</strong> to the original payment method.
          </p>
        </section>
      </article>
    </div>
  );
}
