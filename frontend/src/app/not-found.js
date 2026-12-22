import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded p-8 text-center space-y-4 my-12">
      <h1 className="text-4xl font-bold text-slate-900">404</h1>
      <p className="text-slate-600 text-sm">The page you are looking for could not be found.</p>
      <Link
        href="/"
        className="inline-block bg-blue-700 text-white px-5 py-2 rounded text-sm font-medium hover:bg-blue-800"
      >
        Back to Home
      </Link>
    </div>
  );
}
