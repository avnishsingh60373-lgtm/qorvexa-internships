import Link from 'next/link';
import Breadcrumbs from '../../components/Breadcrumbs';
import { buildMetadata } from '../../lib/seo';

export async function generateMetadata() {
  return buildMetadata({
    title: 'Frequently Asked Questions | Qorvexa Internships',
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
    <div className="max-w-3xl space-y-4">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <Breadcrumbs items={[{ label: 'FAQ' }]} />
      <h1 className="text-2xl font-bold mb-4">Frequently Asked Questions</h1>
      {FAQS.map((item) => (
        <div key={item.q} className="bg-white border border-slate-200 rounded p-5">
          <h2 className="font-bold text-base mb-1">{item.q}</h2>
          <p className="text-sm text-slate-600">{item.a}</p>
        </div>
      ))}
      <div className="pt-4 flex gap-4 text-sm">
        <Link href="/internships" className="text-blue-700 hover:underline">
          Browse Internships →
        </Link>
        <Link href="/contact" className="text-blue-700 hover:underline">
          Contact Support →
        </Link>
      </div>
    </div>
  );
}
