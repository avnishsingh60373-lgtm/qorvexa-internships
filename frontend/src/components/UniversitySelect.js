'use client';

import { useEffect, useRef, useState } from 'react';
import { apiFetch } from '../lib/api';
import { INDIAN_UNIVERSITIES } from '../data/indianUniversities';

export default function UniversitySelect({ value, onChange, required = false }) {
  const [query, setQuery] = useState(value || '');
  const [options, setOptions] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(-1);
  const wrapRef = useRef(null);

  useEffect(() => {
    setQuery(value || '');
  }, [value]);

  useEffect(() => {
    function handleOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (!open || !q) {
      setOptions([]);
      setLoading(false);
      setHighlightIdx(-1);
      return undefined;
    }

    const qLower = q.toLowerCase();

    // Instant client-side search across 398 built-in Indian universities & private institutes
    const localMatches = INDIAN_UNIVERSITIES.filter((u) =>
      u.toLowerCase().includes(qLower)
    ).slice(0, 40);
    setOptions(localMatches);
    setHighlightIdx(-1);

    if (q.length < 3) {
      setLoading(false);
      return undefined;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await apiFetch(`/public/universities?q=${encodeURIComponent(q)}`);
        const apiList = Array.isArray(res.universities) ? res.universities : [];
        const seen = new Set();
        const merged = [];
        for (const name of [...localMatches, ...apiList]) {
          const key = name.toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            merged.push(name);
          }
          if (merged.length >= 50) break;
        }
        setOptions(merged);
      } catch {
        // Keep instant local results if backend API is unreachable
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query, open]);

  function selectItem(name) {
    setQuery(name);
    onChange(name);
    setOpen(false);
  }

  function handleKeyDown(e) {
    if (!open) {
      if (e.key === 'ArrowDown') setOpen(true);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIdx((i) => Math.min(options.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && highlightIdx >= 0 && options[highlightIdx]) {
      e.preventDefault();
      selectItem(options[highlightIdx]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div ref={wrapRef} className="relative">
      <div className="relative">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
        </span>
        <input
          type="text"
          required={required}
          value={query}
          onFocus={() => {
            if (query.trim()) setOpen(true);
          }}
          onChange={(e) => {
            const val = e.target.value;
            setQuery(val);
            onChange(val);
            setOpen(Boolean(val.trim()));
          }}
          onKeyDown={handleKeyDown}
          aria-label="Search University or College"
          autoComplete="organization"
          className="w-full qrx-input-luxe rounded-xl pl-10 pr-10 py-2.5 text-sm text-[#0f172a] font-medium border-2 border-slate-300"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              onChange('');
              setOptions([]);
              setOpen(false);
            }}
            aria-label="Clear university"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900 font-bold text-xs cursor-pointer"
          >
            ✕
          </button>
        )}
      </div>

      {open && query.trim().length > 0 && (
        <div className="absolute left-0 right-0 mt-1.5 bg-white border-2 border-slate-300 rounded-xl shadow-2xl z-50 max-h-60 overflow-y-auto">
          {loading ? (
            <p className="px-4 py-2 text-[11px] font-semibold text-slate-600 border-b border-slate-100">
              Checking live India university API...
            </p>
          ) : null}
          {options.length > 0 ? (
            <ul className="divide-y divide-slate-100">
              {options.map((uni, idx) => (
                <li key={uni}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => selectItem(uni)}
                    className={`w-full text-left px-4 py-2.5 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                      idx === highlightIdx
                        ? 'bg-[#0a1526] text-white'
                        : 'text-[#020617] hover:bg-orange-50 hover:text-[#d9482e]'
                    }`}
                  >
                    {uni}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-2.5 text-xs font-semibold text-slate-700">
              No exact match found in directory.
            </p>
          )}
          {query.trim() && !options.some((u) => u.toLowerCase() === query.trim().toLowerCase()) && (
            <div className="border-t-2 border-slate-200 bg-orange-50/70 px-4 py-2.5">
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => selectItem(query.trim())}
                className="text-xs font-bold text-[#d9482e] hover:text-[#0a1526] cursor-pointer"
              >
                + Use &ldquo;{query.trim()}&rdquo;
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
