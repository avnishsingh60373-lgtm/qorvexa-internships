import Link from 'next/link';
import Breadcrumbs from '../../components/Breadcrumbs';
import { buildMetadata } from '../../lib/seo';

export async function generateMetadata() {
  return buildMetadata({
    title: 'Qorvexa Internships | Frequently Asked Questions',
    description:
      'Answers to common questions about Qorvexa 3-phase project internships, UPI payment verification, and certificates.',
    path: '/faq',
  });
}

const FAQS = [
  {
    q: 'How many project phases are in each internship?',
    a: 'Every internship has exactly 3 sequential project phases. Phase 2 unlocks after Phase 1 passes, and Phase 3 unlocks after Phase 2 passes.',
  },
  {
    q: 'What do I need to submit for each phase?',
    a: 'Watch the provided Hindi or English tutorial video for that phase, build the project, and submit your public GitHub repository URL (github.com/username/repo).',
  },
  {
    q: 'When do I pay the certification fee?',
    a: 'Only after all 3 project phases have passed. Enrollment and project submissions are free; the fee applies only when you request the verified PDF certificate.',
  },
  {
    q: 'How are payments verified?',
    a: 'Payments via Razorpay are verified automatically in seconds and issue your certificate right away. Manual UPI QR payments are verified by the administrator.',
  },
  {
    q: 'How can employers verify my certificate?',
    a: 'Every certificate has a unique serial number (QRX-YYYY-000001), Code128 barcode, and QR code linking directly to the public Verify page.',
  },
];

export default function FaqPage() {
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <Breadcrumbs items={[{ label: 'FAQ' }]} />

      <div
        className="text-white rounded-2xl p-8 shadow-md border border-cyan-500/40"
        style={{ background: 'linear-gradient(135deg, #083344 0%, #0e7490 55%, #06b6d4 100%)' }}
      >
        <span className="inline-block text-xs font-semibold uppercase tracking-wider bg-white/15 text-cyan-50 px-3 py-1 rounded-full mb-3">
          Help Center
        </span>
        <h1 className="text-3xl font-extrabold">Frequently Asked Questions</h1>
        <p className="text-sm text-cyan-50 mt-1.5">
          Everything you need to know about phases, GitHub submissions, payments, and certificates.
        </p>
      </div>

      <div className="space-y-3.5">
        {FAQS.map((item, idx) => (
          <div
            key={item.q}
            className="bg-gradient-to-r from-white to-cyan-50/35 border border-cyan-200 border-l-4 border-l-cyan-600 rounded-2xl p-5 shadow-sm flex items-start gap-4"
          >
            <span className="shrink-0 w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-600 to-teal-500 text-white text-xs font-extrabold flex items-center justify-center mt-0.5 shadow-xs">
              {String(idx + 1).padStart(2, '0')}
            </span>
            <div>
              <h2 className="font-bold text-base text-[#0e2a33] mb-1">{item.q}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{item.a}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="pt-4 flex flex-wrap gap-3 text-sm">
        <Link href="/internships" className="inline-flex items-center bg-cyan-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-cyan-700 shadow-xs">
          Browse Internships →
        </Link>
        <Link href="/contact" className="inline-flex items-center bg-white border border-cyan-200 text-cyan-800 px-4 py-2 rounded-lg font-medium hover:bg-cyan-50">
          Contact Support →
        </Link>
      </div>
    </div>
  );
}
