'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '../../lib/api';

export default function VerifyClient({ initialCert = '' }) {
  const [certInput, setCertInput] = useState(initialCert);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function lookup(code) {
    const trimmed = String(code || '').trim();
    if (!trimmed) {
      setError('Please enter a certificate number (e.g. QRX-2026-000001).');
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
      <form onSubmit={handleSubmit} className="bg-white border border-cyan-100 rounded-xl p-4 flex gap-3 shadow-xs">
        <input
          type="text"
          value={certInput}
          onChange={(e) => setCertInput(e.target.value)}
          placeholder="QRX-2026-000001"
          className="flex-1 border border-cyan-200 rounded-lg px-3 py-2 text-sm uppercase focus:outline-none focus:border-cyan-500"
        />
        <button
          type="submit"
          disabled={loading}
          className="bg-cyan-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-cyan-700 disabled:opacity-50 cursor-pointer shadow-xs"
        >
          {loading ? 'Checking...' : 'Verify'}
        </button>
      </form>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded text-sm">
          {error}
        </div>
      )}

      {result && (
        <div className="bg-white border border-slate-200 rounded p-6 space-y-4">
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
