'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiFetch, API_BASE, UPLOADS_BASE } from '../../../../../lib/api';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function EnrollmentPaymentPage() {
  const { id } = useParams();
  const router = useRouter();
  const [data, setData] = useState(null);
  const [utr, setUtr] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [rzpLoading, setRzpLoading] = useState(false);
  const [streakEligible, setStreakEligible] = useState(false);
  const [claimingStreak, setClaimingStreak] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [paymentTermsAccepted, setPaymentTermsAccepted] = useState(false);
  const [paymentDetailsConfirmed, setPaymentDetailsConfirmed] = useState(false);
  const paymentConsentAccepted = paymentTermsAccepted && paymentDetailsConfirmed;

  async function loadData() {
    try {
      const [res, me] = await Promise.all([
        apiFetch(`/student/enrollments/${id}`),
        apiFetch('/auth/me').catch(() => ({ user: null })),
      ]);
      setData(res);
      setStreakEligible(Boolean(me?.user?.freeRewardUnlocked && !me?.user?.freeRewardUsed));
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

  async function handleRazorpayPay() {
    if (!paymentConsentAccepted) {
      setError('Please check both consent checkboxes before proceeding to payment.');
      return;
    }
    setRzpLoading(true);
    setError('');
    setMessage('');
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        throw new Error('Could not load Razorpay Checkout script. Check your internet connection.');
      }

      const orderRes = await apiFetch(`/student/enrollments/${id}/razorpay/order`, {
        method: 'POST',
        body: JSON.stringify({ paymentConsentAccepted: true }),
      });

      const options = {
        key: orderRes.keyId,
        amount: orderRes.order.amount,
        currency: orderRes.order.currency,
        name: 'Qorvexa Internships',
        description: data.enrollment.internshipId.title,
        order_id: orderRes.order.id,
        handler: async (response) => {
          try {
            const verifyRes = await apiFetch(`/student/enrollments/${id}/razorpay/verify`, {
              method: 'POST',
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            setMessage(verifyRes.message);
            await loadData();
          } catch (err) {
            setError(err.message);
          }
        },
        theme: { color: '#1d4ed8' },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        setError(resp.error?.description || 'Razorpay payment failed.');
      });
      rzp.open();
    } catch (err) {
      setError(err.message);
    } finally {
      setRzpLoading(false);
    }
  }

  async function handleSubmitUtr(e) {
    e.preventDefault();
    if (!paymentConsentAccepted) {
      setError('Please check both consent checkboxes before submitting your UTR.');
      return;
    }
    setSubmitting(true);
    setError('');
    setMessage('');
    try {
      const res = await apiFetch(`/student/enrollments/${id}/payment`, {
        method: 'POST',
        body: JSON.stringify({ utr, paymentConsentAccepted: true }),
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

  const {
    enrollment,
    payment,
    certificate,
    feeInr,
    baseFeeInr,
    festivalDiscount,
    upiId,
    upiQrUrl,
    razorpayEnabled,
    razorpayKeysConfigured,
  } = data;
  const showRazorpay = Boolean(razorpayEnabled && razorpayKeysConfigured);
  const hasFestivalDiscount = Boolean(festivalDiscount?.active && festivalDiscount.discountAmount > 0);

  if (!enrollment.allPhasesPassed) {
    return (
      <div className="max-w-xl mx-auto bg-white border border-cyan-100 rounded-xl p-6 space-y-3 shadow-xs">
        <h1 className="text-xl font-bold text-[#0e2a33]">Payment Locked</h1>
        <p className="text-sm text-slate-600">
          You must complete and pass all 3 project phases before accessing the payment page.
        </p>
        <Link
          href={`/dashboard/enrollments/${id}`}
          className="inline-block bg-cyan-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-cyan-700"
        >
          Back to Project Phases
        </Link>
      </div>
    );
  }

  const canPay =
    !certificate &&
    (!payment ||
      payment.status === 'Rejected' ||
      (payment.gateway === 'razorpay' && payment.status === 'Pending'));

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link href={`/dashboard/enrollments/${id}`} className="inline-flex items-center bg-white border border-cyan-200 text-cyan-800 hover:bg-cyan-50 px-3.5 py-1.5 rounded-lg text-sm font-medium shadow-xs">
        ← Back to Workspace
      </Link>

      <div className="bg-white border border-cyan-100 rounded-xl p-6 space-y-5 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold">Certificate Payment</h1>
          <p className="text-sm text-slate-600">{enrollment.internshipId.title}</p>
        </div>

        {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded">{error}</p>}
        {message && <p className="text-sm text-green-700 bg-green-50 border border-green-200 p-3 rounded">{message}</p>}

        {certificate && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center justify-between">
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

        {!certificate && streakEligible && (
          <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-bold text-emerald-900 text-sm">
                340-Day Continuous Login Reward Unlocked!
              </p>
              <p className="text-xs text-emerald-700">
                You completed a 340-day login streak. Claim your verified certificate for free!
              </p>
            </div>
            <button
              type="button"
              disabled={claimingStreak}
              onClick={async () => {
                setClaimingStreak(true);
                setError('');
                try {
                  const res = await apiFetch(`/student/enrollments/${id}/claim-streak-reward`, {
                    method: 'POST',
                  });
                  setMessage(res.message);
                  await loadData();
                } catch (e) {
                  setError(e.message);
                } finally {
                  setClaimingStreak(false);
                }
              }}
              className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              {claimingStreak ? 'Claiming...' : 'Claim Free Certificate'}
            </button>
          </div>
        )}

        {payment && (
          <div className="border border-slate-200 rounded-lg p-4 space-y-1.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Payment Status</span>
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
              Gateway: {payment.gateway === 'razorpay' ? 'Razorpay' : 'Manual UPI'} •{' '}
              {payment.razorpayPaymentId
                ? `Payment ID: ${payment.razorpayPaymentId}`
                : payment.razorpayOrderId
                ? `Order: ${payment.razorpayOrderId}`
                : `UTR: ${payment.utr}`}{' '}
              • Amount: Rs {payment.amount}
            </p>
            {payment.status === 'Rejected' && payment.rejectionReason && (
              <p className="text-xs text-red-600">
                <strong>Rejection Reason:</strong> {payment.rejectionReason}
              </p>
            )}
          </div>
        )}

        {canPay && hasFestivalDiscount && (
          <div className="bg-gradient-to-r from-rose-600 to-orange-500 text-white rounded-xl p-4 flex flex-wrap items-center justify-between gap-2 shadow-sm">
            <div>
              <p className="font-extrabold text-sm">
                🎉 {festivalDiscount.festivalName} — {festivalDiscount.label}!
              </p>
              <p className="text-xs text-rose-50">
                You save Rs {festivalDiscount.discountAmount} automatically on this certificate.
              </p>
            </div>
            <span className="bg-white/20 px-3 py-1 rounded-full text-xs font-extrabold">
              Rs {baseFeeInr} → Rs {feeInr}
            </span>
          </div>
        )}

        {canPay && (
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2.5 text-xs text-slate-700">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={paymentTermsAccepted}
                onChange={(e) => setPaymentTermsAccepted(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#f05a40] shrink-0 cursor-pointer"
              />
              <span>
                I accept the{' '}
                <Link href="/terms" target="_blank" className="font-bold text-cyan-800 underline">
                  Terms of Service
                </Link>
                ,{' '}
                <Link href="/refund-policy" target="_blank" className="font-bold text-cyan-800 underline">
                  Refund Policy
                </Link>
                , and{' '}
                <Link href="/privacy" target="_blank" className="font-bold text-cyan-800 underline">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={paymentDetailsConfirmed}
                onChange={(e) => setPaymentDetailsConfirmed(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#f05a40] shrink-0 cursor-pointer"
              />
              <span>
                I confirm my profile name, internship track, and payment amount (<strong>Rs {feeInr}</strong>)
                are correct for digital certificate issuance.
              </span>
            </label>
          </div>
        )}

        {canPay && showRazorpay && (
          <div className="bg-cyan-50 border border-cyan-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-lg text-[#0e2a33]">Instant Checkout via Razorpay</h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Pay securely via UPI, Debit/Credit Card, Netbanking, or Wallets. Your certificate
                  is verified and issued automatically right after payment.
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs text-slate-500">Total Fee</p>
                {hasFestivalDiscount && (
                  <p className="text-xs line-through text-slate-400 font-semibold">Rs {baseFeeInr}</p>
                )}
                <p className="text-2xl font-extrabold text-[#0e2a33]">Rs {feeInr}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRazorpayPay}
              disabled={rzpLoading || !paymentConsentAccepted}
              className="w-full sm:w-auto bg-cyan-600 text-white px-6 py-3 rounded-lg text-sm font-semibold hover:bg-cyan-700 disabled:opacity-50 cursor-pointer shadow-sm"
            >
              {rzpLoading ? 'Opening Razorpay...' : `Pay Rs ${feeInr} with Razorpay`}
            </button>
          </div>
        )}

        {canPay && !showRazorpay && (
          <div className="space-y-4">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row gap-6 items-center">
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
                  {hasFestivalDiscount && (
                    <span className="line-through text-slate-400 mr-1.5">Rs {baseFeeInr}</span>
                  )}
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
                disabled={submitting || !paymentConsentAccepted}
                className="bg-slate-900 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Submitting UTR...' : 'Submit UTR for Verification'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
