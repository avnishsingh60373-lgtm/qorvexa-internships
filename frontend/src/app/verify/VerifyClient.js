'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '../../lib/api';

export default function VerifyClient({ initialCert = '' }) {
  const [certInput, setCertInput] = useState(initialCert);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function lookup(code) {
    const trimmed = String(code || '').trim().toUpperCase();
    if (!trimmed) {
      setError('Please enter your certificate number.');
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const data = await apiFetch(`/public/verify/${encodeURIComponent(trimmed)}`);
      setResult(data.certificate);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialCert) {
      lookup(initialCert);
    }
  }, [initialCert]);

  function handleSubmit(e) {
    e.preventDefault();
    lookup(certInput);
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-white border-2 border-slate-300 rounded-2xl p-4 flex flex-col sm:flex-row gap-3 shadow-md">
        <input
          type="text"
          value={certInput}
          onChange={(e) => setCertInput(e.target.value.toUpperCase())}
          aria-label="Certificate Number"
          className="flex-1 qrx-input-luxe border-2 border-slate-300 rounded-xl px-4 py-2.5 text-sm font-mono font-semibold text-[#0f172a] uppercase"
        />
        <button
          type="submit"
          disabled={loading}
          className="qrx-btn-coral-luxe px-6 py-2.5 rounded-xl text-sm font-bold disabled:opacity-50 cursor-pointer"
        >
          {loading ? 'Checking...' : 'Verify →'}
        </button>
      </form>

      {error && (
        <div className="bg-red-50 border-2 border-red-300 text-red-800 p-4 rounded-xl text-sm font-medium">
          {error}
        </div>
      )}

      {result && (
        <div
          className={`bg-white border-2 rounded-2xl p-6 space-y-4 shadow-md qrx-card-rise-3d-1 ${
            result.status === 'Revoked' ? 'border-red-400' : 'border-slate-300'
          }`}
        >
          {result.status === 'Revoked' && (
            <div className="bg-red-600 text-white rounded-xl p-4 flex items-start gap-3 shadow-sm">
              <span className="text-xl leading-none" aria-hidden="true">⚠</span>
              <div className="space-y-0.5 text-sm">
                <p className="font-extrabold uppercase tracking-wider text-xs">Certificate Revoked — Invalid</p>
                <p className="text-red-50 text-xs sm:text-sm">
                  {result.revokeReason || 'This certificate has been revoked by Qorvexa Administration and is no longer valid.'}
                </p>
                {result.revokedAt && (
                  <p className="text-[11px] text-red-100">
                    Revoked on {new Date(result.revokedAt).toLocaleDateString('en-IN')}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <p className="text-xs text-slate-500 uppercase">Document</p>
              <h2 className="text-lg font-bold">{result.title}</h2>
            </div>
            <span
              className={`px-3 py-1 rounded text-sm font-semibold ${
                result.status === 'Valid'
                  ? 'bg-green-100 text-green-800'
                  : 'bg-red-100 text-red-800'
              }`}
            >
              {result.status}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-slate-500 text-xs">Certificate Number</p>
              <p className="font-semibold">{result.certificateNumber}</p>
            </div>
            <div>
              <p className="text-slate-500 text-xs">Student Name</p>
              <p className="font-semibold">{result.studentName}</p>
            </div>
            <div>
              <p className="text-slate-500 text-xs">Internship</p>
              <p className="font-semibold">{result.internshipTitle}</p>
            </div>
            <div>
              <p className="text-slate-500 text-xs">Issue Date</p>
              <p className="font-semibold">
                {new Date(result.issueDate).toLocaleDateString('en-IN')}
              </p>
            </div>
            {result.certificateType && (
              <div>
                <p className="text-slate-500 text-xs">Type</p>
                <p className="font-semibold">{result.certificateType}</p>
              </div>
            )}
          </div>

          {result.phasesSnapshot?.length > 0 && (
            <div className="pt-2 border-t border-slate-200">
              <p className="text-xs text-slate-500 mb-2">Completed Project Phases</p>
              <ol className="list-decimal list-inside text-sm space-y-1 text-slate-700">
                {result.phasesSnapshot.map((p, idx) => (
                  <li key={idx}>{p}</li>
                ))}
              </ol>
            </div>
          )}

          {result.status === 'Revoked' && (
            <div className="bg-red-50 border border-red-200 p-3 rounded text-xs text-red-700">
              <strong>Revoked:</strong> {result.revokeReason || 'Revoked by administrator.'}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
