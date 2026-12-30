import Link from 'next/link';
import { getSiteUrl } from '../lib/seo';

export default function Breadcrumbs({ items = [] }) {
  const siteUrl = getSiteUrl();
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${siteUrl}/`,
      },
      ...items.map((item, idx) => {
        const entry = {
          '@type': 'ListItem',
          position: idx + 2,
          name: item.label,
        };
        if (item.href) {
          entry.item = item.href.startsWith('http')
            ? item.href
            : `${siteUrl}${item.href.startsWith('/') ? item.href : `/${item.href}`}`;
        }
        return entry;
      }),
    ],
  };

  return (
    <nav aria-label="Breadcrumb" className="text-xs mb-5 flex items-center gap-2 overflow-x-auto whitespace-nowrap pb-1 qrx-ent-fade-down">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, '\\u003c'),
        }}
      />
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
