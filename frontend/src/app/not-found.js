import Link from 'next/link';

export const metadata = {
  title: '404 — Page Not Found | Qorvexa Internships',
  description: 'The requested page could not be found on Qorvexa Internships.',
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div className="max-w-xl mx-auto my-12 rounded-3xl overflow-hidden shadow-xl border border-slate-200 bg-white">
      <div className="h-1.5 w-full bg-gradient-to-r from-[#ff6b4a] via-[#e11d48] to-[#06b6d4]" />
      <div className="p-8 sm:p-10 text-center space-y-6">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#0a1526] text-white font-extrabold text-2xl shadow-lg">
          404
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0a1526]">
            Page not found
          </h1>
          <p className="text-sm text-slate-600 max-w-sm mx-auto leading-relaxed">
            This link may be broken or moved. Jump back to a live Qorvexa page below.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="qrx-btn-coral-luxe px-6 py-2.5 rounded-full text-sm font-bold"
          >
            Back to Home
          </Link>
          <Link
            href="/internships"
            className="bg-white border-2 border-[#0a1526] text-[#0a1526] px-5 py-2.5 rounded-full text-sm font-bold hover:bg-[#0a1526] hover:text-white transition"
          >
            Browse Tracks
          </Link>
        </div>
        <div className="pt-4 border-t border-slate-200 flex flex-wrap justify-center gap-4 text-xs font-semibold text-slate-600">
          <Link href="/verify" className="hover:text-[#d9482e] underline">Verify Certificate</Link>
          <Link href="/faq" className="hover:text-[#d9482e] underline">FAQ</Link>
          <Link href="/contact" className="hover:text-[#d9482e] underline">Contact Support</Link>
        </div>
      </div>
    </div>
  );
}
