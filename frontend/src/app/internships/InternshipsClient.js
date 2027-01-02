'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '../../lib/api';
import { showToast } from '../../components/Toast';
import InternshipCardBanner, { getDomainTagClass } from '../../components/InternshipCardBanner';

export default function InternshipsClient({ initialInternships, categories }) {
  const router = useRouter();
  const [allInternships, setAllInternships] = useState(initialInternships || []);
  const [bookmarkIds, setBookmarkIds] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [level, setLevel] = useState('All');
  const [visibleCount, setVisibleCount] = useState(18);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/student/bookmarks')
      .then((d) => setBookmarkIds(d.bookmarkIds || []))
      .catch(() => {});

    // Check URL ?category=... parameter on mount
    try {
      const params = new URLSearchParams(window.location.search);
      const urlCat = params.get('category');
      if (urlCat) setCategory(urlCat);
    } catch {
      // ignore
    }

    if (!initialInternships || initialInternships.length === 0) {
      apiFetch('/public/internships?limit=500')
        .then((d) => setAllInternships(d.internships || []))
        .catch((err) => setError(err.message));
    }
  }, [initialInternships]);

  const internships = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allInternships.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (level !== 'All' && item.level !== level) return false;
      if (!q) return true;
      return (
        (item.title || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q)
      );
    });
  }, [allInternships, search, category, level]);

  useEffect(() => {
    setVisibleCount(18);
  }, [search, category, level]);

  const visibleInternships = useMemo(
    () => internships.slice(0, visibleCount),
    [internships, visibleCount]
  );
  const remainingCount = Math.max(0, internships.length - visibleInternships.length);

  async function toggleBookmark(internshipId) {
    try {
      const data = await apiFetch(`/student/bookmarks/${internshipId}`, { method: 'POST' });
      setBookmarkIds(data.bookmarkIds || []);
      showToast(data.message || 'Wishlist updated.');
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        router.push('/login?next=/internships');
      } else {
        setError(err.message);
        showToast(err.message, 'error');
      }
    }
  }

  return (
    <div className="space-y-6">
      <form
        role="search"
        aria-label="Filter internships"
        onSubmit={(e) => e.preventDefault()}
        className="bg-white border-2 border-slate-300 rounded-2xl p-4 sm:p-5 shadow-md space-y-3.5 qrx-card-rise-3d-1"
      >
        <div className="flex flex-col md:flex-row gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, skill, or topic..."
            aria-label="Search internships"
            className="flex-1 qrx-input-luxe border-2 border-slate-300 rounded-xl px-4 py-2.5 text-sm text-[#020617] font-semibold"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            className="qrx-input-luxe border-2 border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-[#020617] font-semibold"
          >
            <option value="All">All Categories</option>
            {(categories || []).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            aria-label="Filter by difficulty level"
            className="qrx-input-luxe border-2 border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-[#020617] font-semibold"
          >
            <option value="All">All Levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
          <button
            type="submit"
            className="qrx-btn-coral-luxe px-6 py-2.5 rounded-xl text-sm font-bold cursor-pointer border border-orange-200"
          >
            Search
          </button>
        </div>

        {/* Clean Category Filter Pills */}
        <div className="flex flex-wrap gap-2 pt-1">
          {['All', ...(categories || [])].map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={category === cat}
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border-2 cursor-pointer transition-colors duration-150 ${
                category === cat
                  ? 'bg-[#0a1526] text-white border-[#f05a40] shadow-sm'
                  : 'bg-white text-[#0f172a] border-slate-300 hover:bg-orange-50 hover:text-[#c93f26] hover:border-[#f05a40]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between text-xs font-bold text-[#0f172a] pt-1 border-t border-slate-200">
          <span>Showing {internships.length} track{internships.length === 1 ? '' : 's'}</span>
          {(search || category !== 'All' || level !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('All');
                setLevel('All');
              }}
              className="text-[#c93f26] hover:underline cursor-pointer"
            >
              Clear filters <span aria-hidden="true">✕</span>
            </button>
          )}
        </div>
      </form>

      {error && (
        <p className="text-sm font-semibold text-red-800 bg-red-50 border-2 border-red-300 p-3.5 rounded-xl">
          {error}
        </p>
      )}

      {internships.length === 0 ? (
        <div className="text-sm font-medium text-[#0f172a] bg-white border-2 border-slate-300 p-8 rounded-2xl text-center">
          No internships matched your filter.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleInternships.map((item, idx) => {
            const isSaved = bookmarkIds.includes(String(item._id));
            return (
              <div
                key={item._id}
                className="group bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col justify-between qrx-card-interactive"
              >
                <div>
                  <InternshipCardBanner
                    category={item.category}
                    title={item.title}
                    level={item.level}
                    duration={item.duration}
                    index={idx}
                  />
                  <div className="p-5 pb-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`inline-block text-[11px] font-bold border px-2.5 py-0.5 rounded-full ${getDomainTagClass(item.category)}`}>
                        {item.category}
                      </span>
                      <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 px-2 py-0.5 rounded-full">
                        Free Enroll
                      </span>
                    </div>
                    <h2 className="font-extrabold text-base text-[#020617] leading-snug group-hover:text-[#c93f26] transition-colors">
                      {item.title}
                    </h2>
                    {item.description && (
                      <p className="text-xs text-slate-700 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                    )}
                  </div>
                </div>
                <div className="px-5 pb-5 pt-2 flex gap-2">
                  <Link
                    href={`/internships/${item.slug}`}
                    className="flex-1 qrx-btn-navy-luxe inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold py-2.5 px-4 rounded-xl border border-slate-700"
                  >
                    <span>View 3 Phases</span>
                    <span aria-hidden="true" className="group-hover:translate-x-1 transition-transform">→</span>
                  </Link>
                  <button
                    type="button"
                    aria-pressed={isSaved}
                    aria-label={isSaved ? `Remove ${item.title} from wishlist` : `Save ${item.title} to wishlist`}
                    onClick={() => toggleBookmark(item._id)}
                    title={isSaved ? 'Remove from Wishlist' : 'Save to Wishlist'}
                    className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border-2 cursor-pointer transition ${
                      isSaved
                        ? 'bg-orange-50 border-[#f05a40] text-[#c93f26] hover:bg-orange-100'
                        : 'bg-white border-slate-300 text-[#0f172a] hover:bg-slate-100 hover:border-slate-500'
                    }`}
                  >
                    <span aria-hidden="true">{isSaved ? '★' : '☆'}</span> {isSaved ? 'Saved' : 'Save'}
                  </button>
                </div>
              </div>
            );
          })}
          </div>
          {remainingCount > 0 && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((n) => n + 24)}
                className="qrx-btn-navy-luxe px-7 py-3 rounded-full text-sm font-bold cursor-pointer shadow-md"
              >
                Load More Tracks ({remainingCount} remaining) ↓
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
