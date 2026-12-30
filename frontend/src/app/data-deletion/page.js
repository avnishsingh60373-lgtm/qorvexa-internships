import Link from 'next/link';
import Breadcrumbs from '../../components/Breadcrumbs';
import { buildMetadata } from '../../lib/seo';

export async function generateMetadata() {
  return buildMetadata({
    title: 'Qorvexa Internships | Data Deletion & Email Unsubscribe',
    description:
      'Request account deletion, erase your personal data, or unsubscribe from optional Qorvexa emails.',
    path: '/data-deletion',
  });
}

export default function DataDeletionPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Breadcrumbs items={[{ label: 'Data Deletion & Unsubscribe' }]} />

      <div className="relative overflow-hidden text-white rounded-2xl p-8 shadow-xl border border-white/15 qrx-tidewell-hero">
        <div className="pointer-events-none absolute inset-0 qrx-fluted-glass opacity-80" />
        <div className="relative space-y-2">
          <h1 className="text-3xl font-extrabold">Data Deletion &amp; Unsubscribe</h1>
          <p className="text-sm text-slate-200 max-w-xl">
            Full control over your personal data and email preferences under DPDP Act 2023 and GDPR principles.
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 space-y-6 text-sm text-slate-700 shadow-sm">
        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-[#0a1526]">Option 1: Instant Self-Service Account Deletion</h2>
          <p>
            Log into your Student Dashboard and scroll to <strong>Privacy &amp; Delete Account</strong>. Confirm your password and check the confirmation box to immediately erase:
          </p>
          <ul className="list-disc list-inside space-y-1">
            <li>Your profile (name, email, AES-256-GCM encrypted phone, age, college)</li>
            <li>All notifications and reminder history</li>
            <li>All incomplete internship enrollments</li>
          </ul>
          <p className="text-xs text-slate-600">
            Note: Anonymized payment references (without personal link) and issued public certificate serial numbers may be retained strictly for accounting and verification integrity.
          </p>
          <Link
            href="/dashboard"
            className="inline-flex items-center bg-[#0a1526] text-white px-5 py-2.5 rounded-xl text-xs font-bold hover:bg-cyan-800 transition"
          >
            Go to Dashboard → Delete Account
          </Link>
        </section>

        <section className="space-y-2 border-t border-slate-200 pt-5">
          <h2 className="text-lg font-extrabold text-[#0a1526]">Option 2: Unsubscribe from Optional Emails</h2>
          <p>
            Inside your Student Dashboard, you can opt out of optional announcements and reminder emails anytime. Essential security emails (login OTPs, password resets, account deletion confirmations) are sent only when triggered by your actions.
          </p>
        </section>

        <section className="space-y-2 border-t border-slate-200 pt-5">
          <h2 className="text-lg font-extrabold text-[#0a1526]">Option 3: Manual Deletion Request (If You Cannot Log In)</h2>
          <p>
            If you lost access to your account or need manual deletion assistance, send a message from our{' '}
            <Link href="/contact" className="text-cyan-800 font-semibold underline">
              Contact Page
            </Link>{' '}
            using your registered email address with the subject <strong>&ldquo;Data Deletion Request&rdquo;</strong>. We process verified requests within <strong>7 business days</strong>.
          </p>
        </section>
      </div>
    </div>
  );
}
