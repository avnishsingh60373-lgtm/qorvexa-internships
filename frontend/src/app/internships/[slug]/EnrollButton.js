'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch } from '../../../lib/api';

export default function EnrollButton({ internshipId, slug, label = 'Enroll Free in This Internship' }) {
  const router = useRouter();
  const [enrolling, setEnrolling] = useState(false);
  const [error, setError] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [originalWorkConfirmed, setOriginalWorkConfirmed] = useState(false);
  const [offerEmailConsent, setOfferEmailConsent] = useState(true);

  const canEnroll = consentAccepted && originalWorkConfirmed;

  async function handleEnroll() {
    if (!canEnroll) {
      setError('Please check the required consent checkboxes before enrolling.');
      return;
    }
    setEnrolling(true);
    setError('');
    try {
      const data = await apiFetch('/student/enroll', {
        method: 'POST',
        body: JSON.stringify({
          internshipId,
          consentAccepted,
          originalWorkConfirmed,
          offerEmailConsent,
        }),
      });
      router.push(`/dashboard/enrollments/${data.enrollment._id}`);
    } catch (err) {
      if (err.status === 401) {
        router.push(`/login?next=/internships/${slug}`);
        return;
      }
      if (err.status === 409 && err.data?.enrollmentId) {
        router.push(`/dashboard/enrollments/${err.data.enrollmentId}`);
        return;
      }
      setError(err.message);
    } finally {
      setEnrolling(false);
    }
  }

  return (
    <div className="space-y-3 max-w-xl">
      <div className="rounded-xl bg-white/95 border border-slate-200 p-3.5 space-y-2 text-xs text-slate-700 shadow-xs">
        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={consentAccepted}
            onChange={(e) => setConsentAccepted(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-[#f05a40] shrink-0 cursor-pointer"
          />
          <span>
            I accept the{' '}
            <Link href="/terms" target="_blank" rel="noopener noreferrer" className="font-bold text-cyan-800 underline">
              Terms
            </Link>{' '}
            &amp;{' '}
            <Link href="/privacy" target="_blank" rel="noopener noreferrer" className="font-bold text-cyan-800 underline">
              Privacy Policy
            </Link>{' '}
            for this internship track.
          </span>
        </label>
        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={originalWorkConfirmed}
            onChange={(e) => setOriginalWorkConfirmed(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-[#f05a40] shrink-0 cursor-pointer"
          />
          <span>
            I confirm I will submit my own public GitHub repository links for all 3 phases.
          </span>
        </label>
        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={offerEmailConsent}
            onChange={(e) => setOfferEmailConsent(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-cyan-700 shrink-0 cursor-pointer"
          />
          <span>Email my Offer Letter PDF and phase updates to my registered Gmail (optional).</span>
        </label>
      </div>

      {error && (
        <p className="text-xs sm:text-sm font-semibold text-red-800 bg-red-50 border border-red-300 px-3.5 py-2.5 rounded-xl">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={handleEnroll}
        disabled={enrolling || !canEnroll}
        className="qrx-btn-coral-luxe px-7 py-3.5 rounded-xl font-bold text-sm disabled:opacity-50 cursor-pointer inline-flex items-center justify-center gap-2"
      >
        {enrolling ? (
          <>
            <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            <span>Enrolling...</span>
          </>
        ) : (
          <>
            <span>{label}</span>
            <span>→</span>
          </>
        )}
      </button>
    </div>
  );
}
