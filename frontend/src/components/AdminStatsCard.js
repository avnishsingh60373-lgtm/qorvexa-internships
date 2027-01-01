'use client';

export default function AdminStatsCard({
  title,
  value,
  change = null,
  iconPath = '',
  gradient = 'from-[#ff6b4a] to-[#e11d48]',
  sublabel = '',
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#0a1526] via-[#10233d] to-[#152e4d] p-6 shadow-xl transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl">
      {/* Subtle ambient glow (desktop only) */}
      <div
        aria-hidden="true"
        className={`hidden sm:block pointer-events-none absolute -top-10 -right-10 w-28 h-28 rounded-full opacity-25 blur-2xl bg-gradient-to-br ${gradient} transition-opacity duration-300 group-hover:opacity-45`}
      />
      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-300 truncate">
            {title}
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {value}
          </h2>
          {change !== null && change !== undefined && (
            <p className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
              <svg
                className="w-3.5 h-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M7 17 17 7M7 7h10v10" />
              </svg>
              <span>{change}</span>
            </p>
          )}
          {sublabel && !change && (
            <p className="text-[11px] font-medium text-slate-400">{sublabel}</p>
          )}
        </div>
        {iconPath && (
          <div
            className={`shrink-0 w-12 h-12 rounded-2xl bg-gradient-to-br ${gradient} text-white flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:scale-105`}
          >
            <svg
              className="w-5 h-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={iconPath} />
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}
