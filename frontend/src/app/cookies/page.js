import Link from 'next/link';
import Breadcrumbs from '../../components/Breadcrumbs';
import { buildMetadata } from '../../lib/seo';

export async function generateMetadata() {
  return buildMetadata({
    title: 'Qorvexa Internships | Cookies Policy',
    description:
      'Transparent list of every essential cookie and browser storage key used by Qorvexa Internships. Zero ad or tracking cookies.',
    path: '/cookies',
  });
}

const COOKIE_ROWS = [
  {
    name: 'qorvexa_student_token',
    type: 'Essential (httpOnly Cookie)',
    purpose: 'Keeps your student session signed in securely using an HS256 JWT.',
    duration: 'Up to 7 days (or until logout)',
  },
  {
    name: 'qorvexa_admin_token',
    type: 'Essential (httpOnly Cookie)',
    purpose: 'Isolated session token for authorized Admin / Co-Admin logins only.',
    duration: 'Up to 8 hours (or until logout)',
  },
  {
    name: 'qorvexa_csrf',
    type: 'Essential Security Cookie',
    purpose: 'Protects every form submission and API action against Cross-Site Request Forgery.',
    duration: 'Up to 7 days',
  },
  {
    name: 'qorvexa_cookie_consent',
    type: 'Local Storage (Preference)',
    purpose: 'Remembers your cookie banner choice so it does not repeat on every visit.',
    duration: 'Until cleared by user',
  },
  {
    name: 'qorvexa_intro_seen',
    type: 'Session Storage (UX)',
    purpose: 'Ensures the welcome intro animation plays once per browser tab session.',
    duration: 'Current tab session',
  },
];

export default function CookiesPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Breadcrumbs items={[{ label: 'Cookies Policy' }]} />

      <div className="relative overflow-hidden text-white rounded-2xl p-8 shadow-xl border border-white/15 qrx-tidewell-hero">
        <div className="pointer-events-none absolute inset-0 qrx-fluted-glass opacity-80" />
        <div className="relative space-y-2">
          <span className="inline-block text-xs font-semibold uppercase tracking-wider qrx-glass-pill text-slate-100 px-3 py-1 rounded-full">
            Zero Ad Tracking
          </span>
          <h1 className="text-3xl font-extrabold">Cookies &amp; Storage Policy</h1>
          <p className="text-sm text-slate-200 max-w-2xl">
            Qorvexa uses strictly essential cookies for security and login. We do not run Google Analytics, Meta Pixel, or third-party advertising trackers.
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 space-y-5 text-sm text-slate-700 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-700">
              <tr>
                <th className="p-3">Key / Name</th>
                <th className="p-3">Category</th>
                <th className="p-3">Purpose</th>
                <th className="p-3">Retention</th>
              </tr>
            </thead>
            <tbody>
              {COOKIE_ROWS.map((c) => (
                <tr key={c.name} className="border-b border-slate-100">
                  <td className="p-3 font-mono font-bold text-[#0a1526]">{c.name}</td>
                  <td className="p-3 text-slate-700">{c.type}</td>
                  <td className="p-3 text-slate-700">{c.purpose}</td>
                  <td className="p-3 text-slate-600 whitespace-nowrap">{c.duration}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-xs sm:text-sm text-slate-700">
          You can clear cookies anytime in your browser settings. Disabling essential cookies will prevent login and form submissions from working. See also our{' '}
          <Link href="/privacy" className="text-cyan-800 font-semibold underline">
            Privacy Policy
          </Link>{' '}
          and{' '}
          <Link href="/data-deletion" className="text-cyan-800 font-semibold underline">
            Data Deletion &amp; Unsubscribe
          </Link>{' '}
          page.
        </p>
      </div>
    </div>
  );
}
