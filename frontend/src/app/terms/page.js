import Link from 'next/link';
import Breadcrumbs from '../../components/Breadcrumbs';
import { buildMetadata } from '../../lib/seo';

export async function generateMetadata() {
  return buildMetadata({
    title: 'Qorvexa Internships | Terms of Service',
    description:
      'Complete Terms of Service for Qorvexa Internships covering transparent pricing, original project rules, age eligibility, and certificate verification.',
    path: '/terms',
  });
}

export default function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Breadcrumbs items={[{ label: 'Terms of Service' }]} />

      <div className="relative overflow-hidden text-white rounded-2xl p-8 shadow-xl border border-white/15 qrx-tidewell-hero">
        <div className="pointer-events-none absolute inset-0 qrx-fluted-glass opacity-80" />
        <div className="relative space-y-2">
          <span className="inline-block text-xs font-semibold uppercase tracking-wider qrx-glass-pill text-slate-100 px-3 py-1 rounded-full">
            Last Updated: 30 December 2026
          </span>
          <h1 className="text-3xl font-extrabold">Terms of Service</h1>
          <p className="text-sm text-slate-200 max-w-2xl">
            Clear, plain-English terms with zero hidden fees or dark patterns.
          </p>
        </div>
      </div>

      <article className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 space-y-6 text-sm text-slate-700 leading-relaxed shadow-sm">
        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-[#0a1526]">1. Program Scope &amp; Eligibility</h2>
          <p>
            Qorvexa Internships provides self-paced, project-based virtual internships. Enrollment is open to learners aged <strong>13 years and older</strong>. Learners aged 13–17 require <strong>Parent/Guardian Consent</strong> during registration.
          </p>
          <p>
            <strong>No Unsupported Guarantees:</strong> Completion of a virtual project internship certifies the completion of 3 structured GitHub project milestones. It does not guarantee job placement, employment, salary, or university credit unless independently accepted by your institution.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-[#0a1526]">2. Transparent Pricing &amp; No Hidden Fees</h2>
          <ul className="list-disc list-inside space-y-1">
            <li>Account registration, internship enrollment, learning resources, and all 3 project phase submissions are <strong>100% free</strong>.</li>
            <li>The optional verified PDF certificate fee (and any active festival discount) is displayed clearly upfront on the checkout page before you pay.</li>
            <li>There are no auto-renewing subscriptions, recurring charges, or hidden convenience fees.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-[#0a1526]">3. Original Work &amp; Academic Integrity</h2>
          <p>
            You agree to submit only your own original code in public, non-empty GitHub repositories. Submitting plagiarized repos, empty repos, fake/duplicate UTR transaction IDs, or attempting to bypass security checks may result in rejection, account suspension, or certificate revocation.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-[#0a1526]">4. Certificate Verification &amp; Revocation</h2>
          <p>
            Issued certificates carry a unique serial number, barcode, and QR code linked to our public verification page. If a certificate is found to have been obtained through misrepresentation, fraudulent payment, or refunded chargeback, Qorvexa may revoke it and display its revoked status publicly.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-[#0a1526]">5. Intellectual Property &amp; Third-Party Marks</h2>
          <p>
            You retain full ownership of the code you write in your GitHub repositories. Qorvexa branding, platform code, and certificate templates belong to Qorvexa Internships. Technology logos belong to their respective trademark holders; see <Link href="/licenses" className="text-cyan-800 font-semibold underline">Licenses &amp; Attributions</Link>.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-[#0a1526]">6. Account Deletion &amp; Governing Policies</h2>
          <p>
            You may delete your account anytime from your <Link href="/dashboard" className="text-cyan-800 font-semibold underline">Dashboard</Link> or review our <Link href="/privacy" className="text-cyan-800 font-semibold underline">Privacy Policy</Link>, <Link href="/refund-policy" className="text-cyan-800 font-semibold underline">Refund Policy</Link>, <Link href="/cookies" className="text-cyan-800 font-semibold underline">Cookies Policy</Link>, and <Link href="/data-deletion" className="text-cyan-800 font-semibold underline">Data Deletion &amp; Unsubscribe</Link> page.
          </p>
        </section>
      </article>
    </div>
  );
}
