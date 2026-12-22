'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiFetch, API_BASE, UPLOADS_BASE } from '../../../../../lib/api';

export default function EnrollmentPaymentPage() {
  const { id } = useParams();
  const router = useRouter();
  const [data, setData] = useState(null);
  const [utr, setUtr] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadData() {
    try {
      const res = await apiFetch(`/student/enrollments/${id}`);
      setData(res);
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        router.replace('/login');
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (id) loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleSubmitUtr(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setMessage('');
    try {
      const res = await apiFetch(`/student/enrollments/${id}/payment`, {
        method: 'POST',
        body: JSON.stringify({ utr }),
      });
      setMessage(res.message);
      setUtr('');
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p className="text-sm text-slate-600">Loading payment details...</p>;
  if (!data) return <p className="text-sm text-red-600">{error || 'Enrollment not found.'}</p>;

  const { enrollment, payment, certificate, feeInr, upiId, upiQrUrl } = data;

  if (!enrollment.allPhasesPassed) {
    return (
      <div className="max-w-xl bg-white border border-slate-200 rounded p-6 space-y-3">
        <h1 className="text-xl font-bold">Payment Locked</h1>
        <p className="text-sm text-slate-600">
          You must complete and pass all 3 project phases before accessing the payment page.
        </p>
        <Link
          href={`/dashboard/enrollments/${id}`}
          className="inline-block bg-blue-700 text-white px-4 py-2 rounded text-sm"
        >
          Back to Project Phases
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      <Link href={`/dashboard/enrollments/${id}`} className="text-sm text-blue-700 hover:underline">
        ← Back to Workspace
      </Link>

      <div className="bg-white border border-slate-200 rounded p-6 space-y-5">
        <div>
          <h1 className="text-2xl font-bold">Certificate Payment (Manual UPI)</h1>
          <p className="text-sm text-slate-600">{enrollment.internshipId.title}</p>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded p-4 flex flex-col sm:flex-row gap-6 items-center">
          {upiQrUrl ? (
            <img
              src={`${UPLOADS_BASE}${upiQrUrl}`}
              alt="Admin UPI QR Code for Certificate Fee Payment"
              loading="lazy"
              className="w-44 h-44 object-contain bg-white border border-slate-200 rounded p-2"
            />
          ) : (
            <div className="w-44 h-44 flex items-center justify-center bg-white border border-slate-200 rounded text-xs text-slate-400 text-center p-3">
              UPI QR not uploaded yet. Pay using UPI ID.
            </div>
          )}

          <div className="space-y-2 text-sm">
            <p>
              <span className="text-slate-500">Exact Amount:</span>{' '}
              <strong className="text-lg text-slate-900">Rs {feeInr}</strong>
            </p>
            <p>
              <span className="text-slate-500">UPI ID:</span>{' '}
              <strong className="font-mono">{upiId}</strong>
            </p>
            <p className="text-xs text-slate-500">
              Pay the exact amount using any UPI app (GPay, PhonePe, Paytm, BHIM) and enter your
              12-digit UTR / Transaction ID below.
            </p>
          </div>
        </div>

        {payment && (
          <div className="border border-slate-200 rounded p-4 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Latest Payment Attempt</span>
              <span
                className={`text-xs px-2.5 py-0.5 rounded font-medium ${
                  payment.status === 'Certificate Issued' || payment.status === 'Verified'
                    ? 'bg-green-100 text-green-800'
                    : payment.status === 'Rejected'
                    ? 'bg-red-100 text-red-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {payment.status}
              </span>
            </div>
            <p className="text-xs text-slate-600">
              UTR: <span className="font-mono">{payment.utr}</span> • Amount: Rs {payment.amount}
            </p>
            {payment.status === 'Rejected' && payment.rejectionReason && (
              <p className="text-xs text-red-600">
                <strong>Rejection Reason:</strong> {payment.rejectionReason}
              </p>
            )}
          </div>
        )}

        {certificate && (
          <div className="bg-green-50 border border-green-200 rounded p-4 flex items-center justify-between">
            <div>
              <p className="font-bold text-green-900 text-sm">
                Certificate Issued: {certificate.certificateNumber}
              </p>
              <p className="text-xs text-green-700">Your PDF certificate is ready.</p>
            </div>
            <a
              href={`${API_BASE}/student/certificates/${certificate._id}/download`}
              className="bg-green-700 text-white px-4 py-2 rounded text-xs font-medium hover:bg-green-800"
            >
              Download PDF
            </a>
          </div>
        )}

        {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded">{error}</p>}
        {message && <p className="text-sm text-green-700 bg-green-50 border border-green-200 p-3 rounded">{message}</p>}

        {(!payment || payment.status === 'Rejected') && (
          <form onSubmit={handleSubmitUtr} className="space-y-3">
            <div>
              <label className="block text-sm font-medium mb-1">
                12-Digit UPI Transaction ID (UTR)
              </label>
              <input
                type="text"
                required
                pattern="\d{12}"
                maxLength={12}
                value={utr}
                onChange={(e) => setUtr(e.target.value)}
                placeholder="e.g. 412345678901"
                className="w-full border border-slate-300 rounded px-3 py-2 text-sm font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="bg-blue-700 text-white px-5 py-2.5 rounded text-sm font-medium hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Submitting UTR...' : 'Submit UTR for Verification'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
