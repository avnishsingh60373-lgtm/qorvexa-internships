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
      desc: 'Phase 1 starts unlocked. Watch the Hindi or English tutorial video for each phase, build your project, push your code to a public GitHub repository, and submit your GitHub link. Phase 2 unlocks after Phase 1 passes, and Phase 3 unlocks after Phase 2 passes.',
    },
    {
      title: '4. Pay the Certification Fee Online',
      desc: 'Once all 3 phases pass, the payment page unlocks. Pay securely via Razorpay (UPI, Cards, Netbanking) or UPI QR.',
    },
    {
      title: '5. Verification & Certificate Issuance',
      desc: 'Your payment is verified and your PDF certificate (with unique serial number, Code128 barcode, QR code, and signature) is issued and available on your dashboard.',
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
