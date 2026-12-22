import Link from 'next/link';
import Breadcrumbs from '../../components/Breadcrumbs';
import { buildMetadata } from '../../lib/seo';

export async function generateMetadata() {
  return buildMetadata({
    title: 'How It Works | Qorvexa Internships',
    description:
      'Learn how Qorvexa Internships works: 3 project phases, GitHub & YouTube submissions, UPI verification, and PDF certificates.',
    path: '/how-it-works',
  });
}

export default function HowItWorksPage() {
  const steps = [
    {
      title: '1. Create & Verify Your Student Account',
      desc: 'Register with your name, email, phone number, and college. Verify your email with the 6-digit OTP sent to your inbox.',
    },
    {
      title: '2. Enroll in an Internship Track',
      desc: 'Browse 50+ internships across 12 domains and enroll in the track that matches your learning goals.',
    },
    {
      title: '3. Complete 3 Sequential Project Phases',
      desc: 'Phase 1 starts unlocked. Build the project, push your code to a public GitHub repository, record a YouTube walkthrough, and submit both links. Phase 2 unlocks only after Phase 1 passes, and Phase 3 unlocks after Phase 2 passes.',
    },
    {
      title: '4. Pay the Certification Fee via UPI',
      desc: 'Once all 3 phases pass, the payment page unlocks. Scan the admin UPI QR or pay to the UPI ID and submit your 12-digit UTR transaction reference.',
    },
    {
      title: '5. Manual Verification & Certificate Issuance',
      desc: 'The admin verifies your UTR against the bank/UPI statement. Once approved, your PDF certificate (with unique number, Code128 barcode, QR code, and signature) is issued and available on your dashboard.',
    },
  ];

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <Breadcrumbs items={[{ label: 'How It Works' }]} />
        <h1 className="text-2xl font-bold">How Qorvexa Internships Works</h1>
      </div>
      <div className="space-y-4">
        {steps.map((s) => (
          <div key={s.title} className="bg-white border border-slate-200 rounded p-5">
            <h2 className="font-bold text-base mb-1">{s.title}</h2>
            <p className="text-sm text-slate-600">{s.desc}</p>
          </div>
        ))}
      </div>
      <div className="flex gap-4 text-sm">
        <Link href="/internships" className="text-blue-700 hover:underline">
          Browse Internships →
        </Link>
        <Link href="/faq" className="text-blue-700 hover:underline">
          Read FAQ →
        </Link>
      </div>
    </div>
  );
}
