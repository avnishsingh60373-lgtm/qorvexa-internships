import Link from 'next/link';
import Breadcrumbs from '../../components/Breadcrumbs';
import { buildMetadata } from '../../lib/seo';

export async function generateMetadata() {
  return buildMetadata({
    title: 'Qorvexa Internships | Privacy Policy & Data Protection',
    description:
      'Learn how Qorvexa Internships collects, encrypts (AES-256-GCM), protects, and lets you delete your personal data under India DPDP Act 2023 and GDPR principles.',
    path: '/privacy',
  });
}

export default function PrivacyPage() {
  const updatedDate = '30 December 2026';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Breadcrumbs items={[{ label: 'Privacy Policy' }]} />

      <div className="relative overflow-hidden text-white rounded-2xl p-8 shadow-xl border border-white/15 qrx-tidewell-hero qrx-ent-fade-up">
        <div className="pointer-events-none absolute inset-0 qrx-fluted-glass qrx-fluted-flow-2 opacity-80" />
        <div className="relative space-y-2">
          <span className="inline-block text-xs font-semibold uppercase tracking-wider qrx-glass-pill text-slate-100 px-3 py-1 rounded-full">
            Last Updated: {updatedDate}
          </span>
          <h1 className="text-3xl font-extrabold qrx-text-track-1">Privacy Policy</h1>
          <p className="text-sm text-slate-200 max-w-2xl">
            Qorvexa Internships respects your privacy. This policy explains what data we collect, how we encrypt it, your consent rights, and how to delete your account anytime.
          </p>
        </div>
      </div>

      <article className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 space-y-6 text-sm text-slate-700 leading-relaxed shadow-sm">
        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-[#0a1526]">1. Data We Collect</h2>
          <p>We collect only the information needed to run your virtual internship and issue verified credentials:</p>
          <ul className="list-disc list-inside space-y-1">
            <li><strong>Account Details:</strong> Full name, email address, phone number, age, and university/college name.</li>
            <li><strong>Consent Records:</strong> Timestamps of when you accepted our Terms, Privacy Policy, Data Processing Consent, and (if under 18) Parent/Guardian Consent.</li>
            <li><strong>Learning Activity:</strong> Enrolled tracks, phase completion progress, and public GitHub repository links you submit.</li>
            <li><strong>Payment Metadata:</strong> Payment gateway ID, amount paid, and 12-digit UTR (we never store card numbers, CVVs, or UPI PINs).</li>
            <li><strong>Security Metadata:</strong> Masked email delivery logs, CSRF tokens, and anonymized request IDs for fraud/abuse prevention.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-[#0a1526]">2. Encryption &amp; Security Measures</h2>
          <ul className="list-disc list-inside space-y-1">
            <li><strong>Field-Level Encryption at Rest:</strong> Sensitive contact information (student phone numbers) is encrypted inside MongoDB using authenticated <strong>AES-256-GCM</strong> encryption with unique random IVs per record.</li>
            <li><strong>Password Hashing:</strong> Passwords are never stored in plaintext and are hashed using <strong>bcrypt (cost factor 12)</strong>.</li>
            <li><strong>Secure Sessions:</strong> Login tokens are issued as <code>httpOnly</code>, <code>SameSite</code>, <code>HS256</code> JWT cookies with server-side <code>tokenVersion</code> revocation.</li>
            <li><strong>Transport &amp; Web Security:</strong> HTTPS/HSTS in production, strict CORS, CSRF tokens, rate limiting, and Content Security Policy (CSP).</li>
            <li><strong>Redacted Logs:</strong> OTP codes, passwords, and payment secrets are never logged in console output or email delivery logs.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-[#0a1526]">3. Age Requirement &amp; Minor Protection</h2>
          <p>
            Users must be at least <strong>13 years old</strong> to register. Users aged <strong>13 to 17</strong> must provide explicit <strong>Parent/Guardian Consent</strong> during registration confirming that a parent or legal guardian approves their participation.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-[#0a1526]">4. How We Use Your Data</h2>
          <p>
            We use your personal data strictly to verify your email via OTP, send your Offer Letter PDF, verify public GitHub project phases, process certification payments, issue QR-verified certificates, and respond to support requests. We <strong>never sell or rent</strong> your personal data to advertisers or third parties.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-[#0a1526]">5. Public Certificate &amp; Leaderboard Privacy</h2>
          <ul className="list-disc list-inside space-y-1">
            <li><strong>Public Verification (`/verify`):</strong> Shows only certificate serial number, student name, internship title, completed phases, issue date, and validity/revocation status — never emails or phone numbers.</li>
            <li><strong>Public Leaderboard (`/leaderboard`):</strong> Shows only display name, college, certificate count, streak, and optional portfolio code.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-[#0a1526]">6. Third-Party Service Processors</h2>
          <p>We share only minimal data with trusted providers required to deliver core features:</p>
          <ul className="list-disc list-inside space-y-1">
            <li><strong>Gmail SMTP / Email Provider:</strong> Delivers OTPs, offer letters, certificates, and security alerts.</li>
            <li><strong>Razorpay (when enabled):</strong> Processes online payments securely without exposing card/UPI credentials to Qorvexa.</li>
            <li><strong>GitHub API:</strong> Verifies that submitted project repositories are public and non-empty.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-[#0a1526]">7. Your Rights &amp; Self-Service Account Deletion</h2>
          <p>
            Consistent with the <strong>Digital Personal Data Protection (DPDP) Act 2023 (India)</strong> and GDPR principles, you have the right to access, correct, withdraw consent, or permanently erase your personal data:
          </p>
          <ul className="list-disc list-inside space-y-1">
            <li><strong>Update Profile:</strong> Edit your name, phone, or college anytime inside your <Link href="/dashboard" className="text-cyan-800 font-semibold underline">Student Dashboard</Link>.</li>
            <li><strong>Delete Account:</strong> Scroll to <strong>Privacy &amp; Delete Account</strong> in your <Link href="/dashboard" className="text-cyan-800 font-semibold underline">Dashboard</Link>, enter your password, confirm deletion, and your profile, notifications, and incomplete enrollments are erased immediately. (Minimal anonymized accounting records and issued certificate serials may be retained strictly for legal and verification integrity.)</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-[#0a1526]">8. Cookies &amp; Local Storage</h2>
          <p>
            We use only essential cookies (authentication JWTs and CSRF protection token) and lightweight browser storage for UX state (such as skipping the intro splash after first view). We do not use invasive advertising cookies.
          </p>
        </section>

        <section className="space-y-2 border-t border-slate-200 pt-4">
          <h2 className="text-lg font-extrabold text-[#0a1526]">9. Grievance Officer &amp; Contact</h2>
          <p>
            For any privacy inquiry, data correction request, or consent withdrawal, reach us via our{' '}
            <Link href="/contact" className="text-cyan-800 font-semibold underline">
              Contact Page
            </Link>
            . Please also review our{' '}
            <Link href="/terms" className="text-cyan-800 font-semibold underline">
              Terms of Service
            </Link>{' '}
            and{' '}
            <Link href="/refund-policy" className="text-cyan-800 font-semibold underline">
              Refund Policy
            </Link>
            .
          </p>
        </section>
      </article>
    </div>
  );
}
