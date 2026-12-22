import Link from 'next/link';
import Breadcrumbs from '../../components/Breadcrumbs';
import { buildMetadata } from '../../lib/seo';

export async function generateMetadata() {
  return buildMetadata({
    title: 'How It Works | Qorvexa Internships',
    description:
      'Learn how Qorvexa Internships works: 3 project phases, Hindi & English video guides, GitHub submissions, online payment, and PDF certificates.',
    path: '/how-it-works',
  });
}

export default function HowItWorksPage() {
  const steps = [
    {
      num: '01',
      title: 'Create & Verify Your Student Account',
      desc: 'Register with your name, email, phone, and college, then verify your email with the 6-digit OTP.',
    },
    {
      num: '02',
      title: 'Enroll in an Internship Track',
      desc: 'Browse 50+ internships across 12 domains and enroll in the track that matches your goals.',
    },
    {
      num: '03',
      title: 'Complete 3 Sequential Project Phases',
      desc: 'Watch the Hindi or English tutorial video for each phase, build your project, and submit your public GitHub repository URL to unlock the next phase.',
    },
    {
      num: '04',
      title: 'Pay the Certification Fee Online',
      desc: 'Once all 3 phases pass, the payment page unlocks. Pay securely via Razorpay (UPI, Cards, Netbanking) or UPI QR.',
    },
    {
      num: '05',
      title: 'Verification & Certificate Issuance',
      desc: 'Download your verified PDF certificate featuring a unique serial number, Code128 barcode, QR code, and authorized signature.',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <Breadcrumbs items={[{ label: 'How It Works' }]} />
        <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white rounded-2xl p-8 shadow-md">
          <span className="inline-block text-xs font-semibold uppercase tracking-wider bg-blue-800/70 text-blue-100 px-3 py-1 rounded-full mb-3">
            Step-by-Step Guide
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight">How Qorvexa Internships Works</h1>
          <p className="text-slate-300 text-sm mt-2 max-w-xl">
            From enrollment to a verifiable PDF certificate in 5 clear steps.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {steps.map((s) => (
          <div
            key={s.num}
            className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex items-start gap-5 border-l-4 border-l-blue-700"
          >
            <span className="shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-lg bg-blue-50 text-blue-700 font-extrabold text-sm">
              {s.num}
            </span>
            <div>
              <h2 className="font-bold text-lg text-slate-900 mb-1">{s.title}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{s.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-bold text-slate-900">Ready to begin?</p>
          <p className="text-sm text-slate-600">Pick an internship track and start Phase 1 today.</p>
        </div>
        <div className="flex gap-3 text-sm">
          <Link
            href="/internships"
            className="bg-blue-700 text-white px-5 py-2.5 rounded-lg font-medium hover:bg-blue-800 shadow-sm"
          >
            Browse Internships
          </Link>
          <Link
            href="/faq"
            className="bg-white border border-slate-300 text-slate-800 px-4 py-2.5 rounded-lg font-medium hover:bg-slate-50"
          >
            Read FAQ
          </Link>
        </div>
      </div>
    </div>
  );
}
