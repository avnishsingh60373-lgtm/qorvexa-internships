'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { apiFetch } from '../../../lib/api';

export default function AdminPosterPage() {
  const [targetUrl, setTargetUrl] = useState('');
  const [headline, setHeadline] = useState('Build Real GitHub Projects & Earn Verified Certificates');
  const [subtext, setSubtext] = useState('Scan the QR code to explore 200+ tech tracks in Hindi & English.');
  const [subtextEdited, setSubtextEdited] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [feeInr, setFeeInr] = useState(59);
  const [totalInternships, setTotalInternships] = useState(0);
  const [err, setErr] = useState('');

  const trackLabel = totalInternships > 0 ? `${Math.floor(totalInternships / 10) * 10}+` : '200+';

  async function loadPoster(urlValue) {
    setErr('');
    try {
      const q = urlValue ? `?url=${encodeURIComponent(urlValue)}` : '';
      const d = await apiFetch(`/admin/poster-qr${q}`);
      setQrDataUrl(d.qrDataUrl);
      setFeeInr(d.feeInr ?? 59);
      if (typeof d.totalInternships === 'number' && d.totalInternships > 0) {
        setTotalInternships(d.totalInternships);
        const label = `${Math.floor(d.totalInternships / 10) * 10}+`;
        if (!subtextEdited) {
          setSubtext(`Scan the QR code to explore ${label} tech tracks in Hindi & English.`);
        }
      }
      if (!urlValue) setTargetUrl(d.targetUrl || window.location.origin);
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    const defaultUrl = typeof window !== 'undefined' ? window.location.origin : '';
    setTargetUrl(defaultUrl);
    loadPoster(defaultUrl);
  }, []);

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="print:hidden bg-white border border-cyan-100 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-[#0e2a33]">Printable QR Poster</h1>
              <p className="text-sm text-slate-600">
                Customize and print a campus notice-board QR poster for Qorvexa.
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="bg-cyan-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-cyan-700 cursor-pointer"
            >
              Print / Save Poster PDF
            </button>
          </div>

          {err && <p className="text-sm text-red-600">{err}</p>}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
            <div>
              <label className="block text-xs font-medium mb-1">QR Target URL</label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  className="w-full border border-slate-300 rounded px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => loadPoster(targetUrl)}
                  className="bg-slate-900 text-white px-3 py-1.5 rounded text-xs cursor-pointer shrink-0"
                >
                  Update QR
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Poster Headline</label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full border border-slate-300 rounded px-3 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Poster Subtitle</label>
              <input
                type="text"
                value={subtext}
                onChange={(e) => {
                  setSubtextEdited(true);
                  setSubtext(e.target.value);
                }}
                className="w-full border border-slate-300 rounded px-3 py-1.5 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Printable Poster Preview */}
        <div className="max-w-xl mx-auto bg-white border-4 border-[#0e2a33] rounded-3xl p-8 text-center shadow-lg space-y-6">
          <div className="flex items-center justify-center gap-1">
            <span className="sr-only">Qorvexa</span>
            <span aria-hidden="true" className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-600 to-teal-500 text-white text-2xl font-extrabold shadow-sm">
              Q
            </span>
            <span aria-hidden="true" className="text-3xl font-extrabold tracking-tight text-[#0e2a33] leading-none">orvexa</span>
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-extrabold text-[#0e2a33] leading-snug">{headline}</h2>
            <p className="text-sm text-slate-600">{subtext}</p>
          </div>

          {qrDataUrl && (
            <div className="inline-block bg-cyan-50 border-2 border-cyan-200 rounded-2xl p-4">
              <img src={qrDataUrl} alt="Qorvexa Poster QR Code" loading="lazy" className="w-52 h-52 mx-auto" />
              <p className="text-xs font-bold text-cyan-900 mt-2 uppercase tracking-wider">
                Scan to Register &amp; Enroll Free
              </p>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 text-xs pt-2">
            <div className="bg-cyan-50 border border-cyan-100 rounded-xl p-2.5">
              <p className="font-bold text-[#0e2a33]">{trackLabel} Tracks</p>
              <p className="text-slate-500">Web, AI, Cloud</p>
            </div>
            <div className="bg-cyan-50 border border-cyan-100 rounded-xl p-2.5">
              <p className="font-bold text-[#0e2a33]">Hindi &amp; English</p>
              <p className="text-slate-500">Video Guides</p>
            </div>
            <div className="bg-cyan-50 border border-cyan-100 rounded-xl p-2.5">
              <p className="font-bold text-[#0e2a33]">Rs {feeInr}</p>
              <p className="text-slate-500">Verified Cert</p>
            </div>
          </div>

          <p className="font-mono text-xs text-slate-500 break-all">{targetUrl}</p>
        </div>
      </div>
    </AdminShell>
  );
}
