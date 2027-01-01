export function getSiteUrl() {
  const raw =
    process.env.SITE_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

export function clampTitle(title) {
  const t = String(title || 'Qorvexa Internships').trim();
  return t.length <= 60 ? t : `${t.slice(0, 57).trim()}...`;
}

export function clampDescription(desc) {
  const d = String(
    desc ||
      'Project-based virtual internships with 3 GitHub & YouTube phases and QR-verified certificates.'
  ).trim();
  return d.length <= 160 ? d : `${d.slice(0, 157).trim()}...`;
}

export function buildMetadata({
  title,
  description,
  path = '/',
  noindex = false,
  type = 'website',
}) {
  const siteUrl = getSiteUrl();
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const canonical = `${siteUrl}${cleanPath}`;
  const safeTitle = clampTitle(title);
  const safeDesc = clampDescription(description);

  const ogImage = `${siteUrl}/og-image.png`;
  const twImage = `${siteUrl}/og-image.png`;

  return {
    title: safeTitle,
    description: safeDesc,
    alternates: {
      canonical,
    },
    robots: noindex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    openGraph: {
      title: safeTitle,
      description: safeDesc,
      url: canonical,
      siteName: 'Qorvexa Internships',
      locale: 'en_IN',
      type,
      images: [
        {
          url: ogImage,
          secureUrl: ogImage,
          type: 'image/png',
          width: 1200,
          height: 630,
          alt: safeTitle,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: safeTitle,
      description: safeDesc,
      images: [twImage],
    },
  };
}
