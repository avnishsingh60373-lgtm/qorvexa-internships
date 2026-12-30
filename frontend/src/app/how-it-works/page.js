import Link from 'next/link';
import Breadcrumbs from '../../components/Breadcrumbs';
import { API_BASE } from '../../lib/api';
import { buildMetadata } from '../../lib/seo';

export const revalidate = 30;

async function getCatalogStats() {
  try {
    const res = await fetch(`${API_BASE}/public/settings`, { next: { revalidate: 30 } });
    if (!res.ok) return { totalInternships: 0, totalCategories: 12 };
    const data = await res.json();
    return {
      totalInternships: Number(data.totalInternships) || 0,
      totalCategories: Number(data.totalCategories) || 12,
    };
  } catch {
    return { totalInternships: 0, totalCategories: 12 };
  }
}

export async function generateMetadata() {
  return buildMetadata({
    title: 'Qorvexa Internships | How It Works',
    description:
      'Learn how Qorvexa Internships works: 3 project phases, Hindi & English video guides, GitHub submissions, online payment, and PDF certificates.',
    path: '/how-it-works',
  });
}

export default async function HowItWorksPage() {
  const { totalInternships, totalCategories } = await getCatalogStats();
  const trackLabel = totalInternships > 0 ? `${Math.floor(totalInternships / 10) * 10}+` : '200+';

  const steps = [
    {
      num: '01',
      title: 'Create & Verify Your Student Account',
      desc: 'Register with your name, email, phone, and college, then verify your email with the 6-digit OTP.',
    },
    {
      num: '02',
      title: 'Enroll in an Internship Track',
      desc: `Browse ${trackLabel} internships across ${totalCategories} domains and enroll in the track that matches your goals.`,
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
        <div className="relative overflow-hidden text-white rounded-2xl p-8 shadow-xl border border-white/15 qrx-tidewell-hero qrx-ent-fade-up">
          <div className="pointer-events-none absolute inset-0 qrx-fluted-glass qrx-fluted-flow-2 opacity-80" />
          <div className="relative">
            <span className="inline-block text-xs font-semibold uppercase tracking-wider qrx-glass-pill text-slate-100 px-3 py-1 rounded-full mb-3">
              Step-by-Step Guide
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight qrx-text-track-1">How Qorvexa Works</h1>
            <p className="text-slate-200 text-sm mt-2 max-w-xl">
              From enrollment to a verifiable PDF certificate in 5 clear steps.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {steps.map((s, idx) => (
          <div
            key={s.num}
            className={`bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex items-start gap-5 border-l-4 border-l-[#f05a40] qrx-card-interactive qrx-grid-item-${idx + 1}`}
          >
            <span className="shrink-0 inline-flex items-center justify-center w-11 h-11 rounded-xl bg-[#0a1526] text-white font-extrabold text-sm shadow-xs">
              {s.num}
            </span>
            <div>
              <h2 className="font-bold text-lg text-[#0a1526] mb-1">{s.title}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{s.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="qrx-tidewell-hero text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-lg">
        <div>
          <p className="font-bold text-white">Ready to begin?</p>
          <p className="text-sm text-slate-200">Pick an internship track and start Phase 1 today.</p>
        </div>
        <div className="flex gap-3 text-sm">
          <Link
            href="/internships"
            className="qrx-btn-coral px-5 py-2.5 rounded-full font-semibold"
          >
            Browse Internships
          </Link>
          <Link
            href="/faq"
            className="qrx-glass-pill text-white px-4 py-2.5 rounded-full font-medium hover:bg-white/15"
          >
            Read FAQ
          </Link>
        </div>
      </div>
    </div>
  );
}
