import Link from 'next/link';

export default function Breadcrumbs({ items = [] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-xs text-slate-500 mb-4 flex flex-wrap items-center gap-1.5">
      <Link href="/" className="hover:text-blue-700 hover:underline">
        Home
      </Link>
      {items.map((item, idx) => (
        <span key={idx} className="flex items-center gap-1.5">
          <span>/</span>
          {item.href && idx < items.length - 1 ? (
            <Link href={item.href} className="hover:text-blue-700 hover:underline">
              {item.label}
            </Link>
          ) : (
            <span className="text-slate-700 font-medium">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
