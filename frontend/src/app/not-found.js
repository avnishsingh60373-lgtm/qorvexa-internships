import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="max-w-lg mx-auto bg-white border border-cyan-100 rounded-xl p-8 text-center space-y-4 my-12 shadow-xs">
      <h1 className="text-4xl font-bold text-[#0e2a33]">404</h1>
      <p className="text-slate-600 text-sm">The page you are looking for could not be found.</p>
      <Link
        href="/"
        className="inline-block bg-cyan-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-cyan-700 shadow-xs"
      >
        Back to Home
      </Link>
    </div>
  );
}
