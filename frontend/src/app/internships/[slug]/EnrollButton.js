'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '../../../lib/api';

export default function EnrollButton({ internshipId, slug }) {
  const router = useRouter();
  const [enrolling, setEnrolling] = useState(false);
  const [error, setError] = useState('');

  async function handleEnroll() {
    setEnrolling(true);
    setError('');
    try {
      const data = await apiFetch('/student/enroll', {
        method: 'POST',
        body: JSON.stringify({ internshipId }),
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
    <div className="space-y-2">
      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded">{error}</p>
      )}
      <button
        type="button"
        onClick={handleEnroll}
        disabled={enrolling}
        className="bg-cyan-600 text-white px-6 py-2.5 rounded-lg font-semibold text-sm hover:bg-cyan-700 disabled:opacity-50 cursor-pointer shadow-sm"
      >
        {enrolling ? 'Enrolling...' : 'Enroll in This Internship'}
      </button>
    </div>
  );
}
