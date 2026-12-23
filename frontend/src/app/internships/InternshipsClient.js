'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '../../lib/api';
import { getCategoryImage } from '../../lib/categoryImages';
import { showToast } from '../../components/Toast';

export default function InternshipsClient({ initialInternships, categories }) {
  const router = useRouter();
  const [internships, setInternships] = useState(initialInternships || []);
  const [bookmarkIds, setBookmarkIds] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [level, setLevel] = useState('All');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/student/bookmarks')
      .then((d) => setBookmarkIds(d.bookmarkIds || []))
      .catch(() => {});
  }, []);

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

  async function loadInternships(q = search, cat = category, lvl = level) {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('search', q.trim());
      if (cat && cat !== 'All') params.set('category', cat);
      if (lvl && lvl !== 'All') params.set('level', lvl);
      params.set('limit', '100');
      const data = await apiFetch(`/public/internships?${params.toString()}`);
      setInternships(data.internships || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const isFirstSearch = useRef(true);

  useEffect(() => {
    if (isFirstSearch.current) {
      isFirstSearch.current = false;
      return undefined;
    }
    const timer = setTimeout(() => {
      loadInternships(search, category, level);
    }, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    loadInternships(search, category, level);
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSearchSubmit}
        className="bg-white border border-slate-200 rounded p-4 flex flex-col md:flex-row gap-3"
      >
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search internships (e.g. React, Python, AWS, ML)..."
          className="flex-1 border border-slate-300 rounded px-3 py-2 text-sm"
        />
        <select
          value={category}
          onChange={(e) => {
            const val = e.target.value;
            setCategory(val);
            loadInternships(search, val, level);
          }}
          className="border border-slate-300 rounded px-3 py-2 text-sm"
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
          onChange={(e) => {
            const val = e.target.value;
            setLevel(val);
            loadInternships(search, category, val);
          }}
          className="border border-slate-300 rounded px-3 py-2 text-sm"
        >
          <option value="All">All Levels</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>
        <button
          type="submit"
          className="bg-cyan-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-cyan-700 cursor-pointer shadow-xs"
        >
          Search
        </button>
      </form>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded">{error}</p>
      )}

      {loading ? (
        <p className="text-sm text-slate-600">Loading internships...</p>
      ) : internships.length === 0 ? (
        <p className="text-sm text-slate-600 bg-white border border-slate-200 p-6 rounded">
          No internships matched your filter.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {internships.map((item) => (
            <div
              key={item._id}
              className="bg-white border border-cyan-100 rounded-xl overflow-hidden shadow-sm flex flex-col justify-between"
            >
              <div>
                <img
                  src={getCategoryImage(item.category)}
                  alt={`${item.title} - ${item.category} Internship`}
                  loading="lazy"
                  className="w-full h-36 object-cover"
                />
                <div className="p-5 pb-3">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-semibold bg-cyan-50 text-cyan-800 px-2.5 py-1 rounded-md">
                      {item.category}
                    </span>
                    <span className="text-xs text-slate-500">
                      {item.level} • {item.duration}
                    </span>
                  </div>
                  <h2 className="font-bold text-base text-slate-900">{item.title}</h2>
                </div>
              </div>
              <div className="px-5 pb-5 flex gap-2">
                <Link
                  href={`/internships/${item.slug}`}
                  className="flex-1 text-center bg-cyan-700 text-white text-sm font-medium py-2.5 px-4 rounded-lg hover:bg-cyan-800"
                >
                  View Details &amp; Phases →
                </Link>
                <button
                  type="button"
                  onClick={() => toggleBookmark(item._id)}
                  title={bookmarkIds.includes(String(item._id)) ? 'Remove from Wishlist' : 'Save to Wishlist'}
                  className={`px-3 py-2.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    bookmarkIds.includes(String(item._id))
                      ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                      : 'bg-cyan-50 border-cyan-200 text-cyan-800 hover:bg-cyan-100'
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
