import Link from 'next/link';

export default function Breadcrumbs({ items = [] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-xs mb-5 flex items-center gap-2 overflow-x-auto whitespace-nowrap pb-1 qrx-ent-fade-down">
      <Link
        href="/"
        className="inline-flex items-center px-3 py-1 rounded-full bg-white border border-slate-200 text-[#0a1526] hover:bg-slate-50 font-medium shadow-xs"
      >
        Home
      </Link>
      {items.map((item, idx) => (
        <span key={idx} className="inline-flex items-center gap-2">
          <span className="text-[#f05a40] font-semibold">›</span>
          {item.href && idx < items.length - 1 ? (
            <Link
              href={item.href}
              className="inline-flex items-center px-3 py-1 rounded-full bg-white border border-slate-200 text-[#0a1526] hover:bg-slate-50 font-medium shadow-xs"
            >
              {item.label}
            </Link>
          ) : (
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#0a1526] text-white font-semibold shadow-xs">
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}
