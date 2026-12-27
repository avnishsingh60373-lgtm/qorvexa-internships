'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '../../lib/api';
import { getCategoryImage } from '../../lib/categoryImages';
import { showToast } from '../../components/Toast';

export default function InternshipsClient({ initialInternships, categories }) {
  const router = useRouter();
  const [allInternships, setAllInternships] = useState(initialInternships || []);
  const [bookmarkIds, setBookmarkIds] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [level, setLevel] = useState('All');
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/student/bookmarks')
      .then((d) => setBookmarkIds(d.bookmarkIds || []))
      .catch(() => {});
    if (!initialInternships || initialInternships.length === 0) {
      apiFetch('/public/internships?limit=100')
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

  function handleSearchSubmit(e) {
    e.preventDefault();
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSearchSubmit}
        className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3 qrx-ent-fade-up"
      >
        <div className="flex flex-col md:flex-row gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search internships (e.g. React, Python, AWS, ML)..."
            className="flex-1 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2.5 text-sm"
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
            className="border border-slate-300 rounded-xl px-3 py-2.5 text-sm"
          >
            <option value="All">All Levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
          <button
            type="submit"
            className="qrx-btn-coral px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
          >
            Search
          </button>
        </div>

        {/* Quick Category Filter Pills */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {['All', ...(categories || [])].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition ${
                category === cat
                  ? 'bg-[#0a1526] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-orange-50 hover:text-[#e0482e]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </form>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded">{error}</p>
      )}

      {internships.length === 0 ? (
        <p className="text-sm text-slate-600 bg-white border border-slate-200 p-6 rounded">
          No internships matched your filter.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {internships.map((item, idx) => (
            <div
              key={item._id}
              className={`bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col justify-between qrx-card-interactive qrx-fade-up qrx-stagger-${(idx % 6) + 1}`}
            >
              <div>
                <div className="relative overflow-hidden bg-[#0a1526]">
                  <img
                    src={getCategoryImage(item.category, item.slug)}
                    alt={`${item.title} - ${item.category} Internship`}
                    loading="lazy"
                    className="w-full h-36 object-cover opacity-90"
                  />
                  <div className="pointer-events-none absolute inset-0 qrx-fluted-glass opacity-35" />
                </div>
                <div className="p-5 pb-3">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-semibold bg-orange-50 text-[#e0482e] border border-orange-200 px-2.5 py-0.5 rounded-full">
                      {item.category}
                    </span>
                    <span className="text-xs text-slate-500">
                      {item.level} • {item.duration}
                    </span>
                  </div>
                  <h2 className="font-bold text-base text-[#0a1526]">{item.title}</h2>
                </div>
              </div>
              <div className="px-5 pb-5 flex gap-2">
                <Link
                  href={`/internships/${item.slug}`}
                  className="flex-1 text-center bg-[#0a1526] text-white text-sm font-medium py-2.5 px-4 rounded-xl hover:bg-[#f05a40]"
                >
                  View Details &amp; Phases →
                </Link>
                <button
                  type="button"
                  onClick={() => toggleBookmark(item._id)}
                  title={bookmarkIds.includes(String(item._id)) ? 'Remove from Wishlist' : 'Save to Wishlist'}
                  className={`px-3 py-2.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                    bookmarkIds.includes(String(item._id))
                      ? 'bg-orange-50 border-orange-300 text-[#e0482e] hover:bg-orange-100'
                      : 'bg-slate-50 border-slate-200 text-[#0a1526] hover:bg-slate-100'
                  }`}
                >
                  {bookmarkIds.includes(String(item._id)) ? '★ Saved' : '☆ Save'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
