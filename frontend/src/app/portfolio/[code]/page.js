'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { apiFetch } from '../../../lib/api';

export default function StudentPortfolioPage() {
  const { code } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!code) return;
    apiFetch(`/public/portfolio/${encodeURIComponent(code)}`)
      .then((d) => setData(d))
      .catch((e) => setError(e.message || 'Portfolio not found.'))
      .finally(() => setLoading(false));
  }, [code]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto bg-white border border-cyan-100 rounded-2xl p-8 text-center text-sm text-slate-600">
        Loading student portfolio...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-cyan-100 rounded-2xl p-8 text-center space-y-4">
        <h1 className="text-xl font-bold text-[#0e2a33]">Portfolio Not Found</h1>
        <p className="text-sm text-slate-600">{error || 'Invalid portfolio link.'}</p>
        <Link href="/internships" className="inline-block bg-cyan-600 text-white px-4 py-2 rounded-lg text-sm font-medium">
          Explore Internships
        </Link>
      </div>
    );
  }

  const { student, certificates, projects } = data;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div
        className="rounded-2xl p-7 text-white shadow-md border border-cyan-500/40"
        style={{ background: 'linear-gradient(135deg, #083344 0%, #0e7490 55%, #06b6d4 100%)' }}
      >
        <span className="inline-block text-xs font-semibold uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full mb-3">
          Verified Student Portfolio
        </span>
        <h1 className="text-3xl font-extrabold">{student.name}</h1>
        <p className="text-sm text-cyan-100 mt-1">{student.college}</p>
        <div className="flex flex-wrap gap-3 mt-4 text-xs">
          <span className="bg-white/15 px-3 py-1 rounded-full">
            {certificates.length} Verified Certificate{certificates.length === 1 ? '' : 's'}
          </span>
          <span className="bg-white/15 px-3 py-1 rounded-full">
            {projects.length} Project Track{projects.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-[#0e2a33]">Verified Certificates</h2>
        {certificates.length === 0 ? (
          <p className="bg-white border border-cyan-100 rounded-xl p-5 text-sm text-slate-600">
            No certificates issued yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {certificates.map((cert) => (
              <div key={cert.certificateNumber} className="bg-white border border-cyan-100 rounded-xl p-5 shadow-xs space-y-2">
                <span className="font-mono text-xs font-bold text-cyan-800 bg-cyan-50 border border-cyan-200 px-2.5 py-0.5 rounded">
                  {cert.certificateNumber}
                </span>
                <h3 className="font-bold text-[#0e2a33]">{cert.internshipTitle}</h3>
                <p className="text-xs text-slate-500">
                  Issued: {new Date(cert.issueDate).toLocaleDateString('en-IN')}
                </p>
                <Link
                  href={`/verify?cert=${encodeURIComponent(cert.certificateNumber)}`}
                  className="inline-block text-xs font-semibold text-cyan-700 hover:underline pt-1"
                >
                  Verify Authenticity →
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-[#0e2a33]">GitHub Engineering Projects</h2>
        {projects.length === 0 ? (
          <p className="bg-white border border-cyan-100 rounded-xl p-5 text-sm text-slate-600">
            No public project submissions yet.
          </p>
        ) : (
          <div className="space-y-3">
            {projects.map((p, i) => (
              <div key={`${p.slug}-${i}`} className="bg-white border border-cyan-100 rounded-xl p-5 shadow-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-[#0e2a33]">{p.internshipTitle}</h3>
                  <span className="text-xs bg-cyan-50 text-cyan-800 border border-cyan-200 px-2.5 py-0.5 rounded-full">
                    {p.category}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {p.githubUrls.map((url, idx) => (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs bg-slate-100 hover:bg-cyan-50 border border-slate-200 text-cyan-800 px-3 py-1 rounded-lg font-medium"
                    >
                      Phase {idx + 1} Repo ↗
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
