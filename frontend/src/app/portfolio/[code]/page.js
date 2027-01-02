'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { apiFetch } from '../../../lib/api';
import { showToast } from '../../../components/Toast';
import InternshipCardBanner, { getDomainTagClass } from '../../../components/InternshipCardBanner';

export default function StudentPortfolioPage() {
  const { code } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!code) return;
    apiFetch(`/public/portfolio/${encodeURIComponent(code)}`)
      .then((d) => setData(d))
      .catch((e) => setError(e.message || 'Portfolio not found.'))
      .finally(() => setLoading(false));
  }, [code]);

  function copyPortfolioUrl() {
    if (typeof window === 'undefined') return;
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    showToast('Portfolio link copied!');
    setTimeout(() => setCopied(false), 2500);
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto bg-white border-2 border-slate-300 rounded-3xl p-10 text-center text-sm font-bold text-[#0a1526]">
        Loading verified student portfolio...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-2xl mx-auto bg-white border-2 border-slate-300 rounded-3xl p-10 text-center space-y-4 shadow-lg">
        <h1 className="text-2xl font-extrabold text-[#0a1526]">Portfolio Not Found</h1>
        <p className="text-sm text-slate-700">{error || 'Invalid portfolio link.'}</p>
        <Link href="/internships" className="inline-block qrx-btn-coral-luxe px-6 py-2.5 rounded-xl text-sm font-bold border border-orange-200">
          Explore Internships →
        </Link>
      </div>
    );
  }

  const { student, certificates = [], projects = [] } = data;
  const totalRepos = projects.reduce((sum, p) => sum + (p.githubUrls?.length || 0), 0);
  const domains = Array.from(new Set(projects.map((p) => p.category).filter(Boolean)));
  const joinedLabel = student.joinedAt
    ? new Date(student.joinedAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
    : '';

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Showcase Hero Card */}
      <section className="relative overflow-hidden rounded-3xl p-7 sm:p-10 text-white shadow-2xl border-2 border-white/20 qrx-tidewell-hero qrx-iris-in-1">
        <div className="pointer-events-none absolute inset-0 qrx-fluted-glass qrx-glass-shimmer-2 opacity-75" />
        <div
          className="hidden sm:block pointer-events-none absolute -top-20 -right-12 w-72 h-72 rounded-full blur-3xl qrx-aura-3"
          style={{ background: 'radial-gradient(circle, rgba(240,90,64,0.45) 0%, transparent 70%)' }}
        />

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-5">
            <div className="shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-[#ff6b4a] via-[#f05a40] to-[#e11d48] text-white font-extrabold text-3xl flex items-center justify-center border-2 border-white/40 shadow-xl qrx-coral-beam-2">
              {(student.name || 'S')[0].toUpperCase()}
            </div>
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest bg-white/15 border border-white/30 px-3 py-1 rounded-full">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                Verified Engineering Portfolio
              </span>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                {student.name}
              </h1>
              <p className="text-sm text-slate-100 font-medium">
                {student.college}
                {joinedLabel ? ` • Member since ${joinedLabel}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={copyPortfolioUrl}
              className="bg-white text-[#0a1526] border-2 border-slate-200 px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-orange-50 hover:border-[#f05a40] cursor-pointer shadow-md"
            >
              {copied ? '✓ Link Copied!' : 'Share Portfolio Link'}
            </button>
            <Link
              href="/verify"
              className="qrx-btn-coral-luxe px-4 py-2.5 rounded-xl text-xs font-bold border border-orange-200"
            >
              Verify Credentials →
            </Link>
          </div>
        </div>

        {/* 4 Live Portfolio Stats */}
        <div className="relative mt-8 pt-6 border-t border-white/20 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Verified Certificates', value: certificates.length },
            { label: 'Project Tracks', value: projects.length },
            { label: 'GitHub Repositories', value: totalRepos },
            { label: 'Classmate Referrals', value: student.referralCount || 0 },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl bg-white/10 border border-white/20 p-3.5 backdrop-blur-sm">
              <p className="text-[11px] uppercase tracking-wider text-slate-200 font-bold">{stat.label}</p>
              <p className="text-2xl font-extrabold text-white mt-0.5">{stat.value}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Earned Skills & Domains */}
      {domains.length > 0 && (
        <section className="bg-white border-2 border-slate-300 rounded-2xl p-5 shadow-sm space-y-3">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0a1526]">
            Demonstrated Tech Domains
          </h2>
          <div className="flex flex-wrap gap-2">
            {domains.map((dom) => (
              <span
                key={dom}
                className={`text-xs font-bold border-2 px-3.5 py-1 rounded-full ${getDomainTagClass(dom)}`}
              >
                {dom}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Verified Certificates */}
      <section className="space-y-4">
        <h2 className="text-2xl font-extrabold text-[#0a1526]">Verified Certificates</h2>
        {certificates.length === 0 ? (
          <div className="bg-white border-2 border-slate-300 rounded-2xl p-8 text-center space-y-3 shadow-sm">
            <div className="text-3xl">🎓</div>
            <p className="text-sm font-bold text-[#0a1526]">No verified certificates issued yet.</p>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              Once {student.name} completes all 3 project phases and earns a certificate, it will appear here with a live QR verification badge.
            </p>
            <Link href="/internships" className="inline-block qrx-btn-navy-luxe px-5 py-2 rounded-xl text-xs font-bold border border-slate-700">
              Explore Internships →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {certificates.map((cert, idx) => (
              <div key={cert.certificateNumber} className={`bg-white border-2 border-slate-300 rounded-2xl overflow-hidden shadow-md qrx-card-interactive qrx-card-rise-3d-${idx + 1}`}>
                <div className="h-2 bg-gradient-to-r from-[#f05a40] via-[#e11d48] to-[#06b6d4]" />
                <div className="p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-extrabold text-[#0a1526] bg-cyan-50 border-2 border-cyan-400 px-2.5 py-0.5 rounded-lg">
                      {cert.certificateNumber}
                    </span>
                    <span className="text-[11px] font-bold text-emerald-900 bg-emerald-50 border border-emerald-400 px-2.5 py-0.5 rounded-full">
                      ✓ Valid
                    </span>
                  </div>
                  <h3 className="font-extrabold text-lg text-[#0a1526]">{cert.internshipTitle}</h3>
                  <div className="flex items-center justify-between text-xs font-medium text-slate-600">
                    <span>Issued: {new Date(cert.issueDate).toLocaleDateString('en-IN')}</span>
                    <span>Verified {cert.verificationCount || 0}×</span>
                  </div>
                  <Link
                    href={`/verify?cert=${encodeURIComponent(cert.certificateNumber)}`}
                    className="inline-flex items-center justify-center w-full qrx-btn-navy-luxe py-2.5 rounded-xl text-xs font-bold border border-slate-700"
                  >
                    Verify Authenticity ↗
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* GitHub Engineering Projects */}
      <section className="space-y-4">
        <h2 className="text-2xl font-extrabold text-[#0a1526]">GitHub Engineering Projects</h2>
        {projects.length === 0 ? (
          <div className="bg-white border-2 border-slate-300 rounded-2xl p-8 text-center space-y-3 shadow-sm">
            <div className="text-3xl">💻</div>
            <p className="text-sm font-bold text-[#0a1526]">No public project submissions yet.</p>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              Submitted GitHub project repositories for each internship phase are showcased automatically here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {projects.map((p, i) => (
              <div key={`${p.slug}-${i}`} className="bg-white border-2 border-slate-300 rounded-2xl overflow-hidden shadow-md flex flex-col justify-between qrx-card-interactive">
                <InternshipCardBanner
                  category={p.category}
                  title={p.internshipTitle}
                  level={p.allPhasesPassed ? 'Completed' : 'In Progress'}
                  duration={`${p.githubUrls?.length || 0} Repo${p.githubUrls?.length === 1 ? '' : 's'}`}
                  index={i}
                />
                <div className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-extrabold text-base text-[#0a1526]">{p.internshipTitle}</h3>
                    <span className={`text-[11px] font-bold border px-2.5 py-0.5 rounded-full ${getDomainTagClass(p.category)}`}>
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
                        className="inline-flex items-center gap-1.5 text-xs bg-white hover:bg-orange-50 border-2 border-slate-300 hover:border-[#f05a40] text-[#0a1526] px-3.5 py-2 rounded-xl font-bold transition"
                      >
                        <span>Phase {idx + 1} Repo</span>
                        <span>↗</span>
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
