import { headers } from 'next/headers';
import { Plus_Jakarta_Sans, Space_Grotesk } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-body',
  weight: ['400', '500', '600', '700'],
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-heading',
  weight: ['600', '700'],
});
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ToastContainer from '../components/Toast';
import ServiceWorkerRegister from '../components/ServiceWorkerRegister';
import CookieConsentBanner from '../components/CookieConsentBanner';
import Analytics from '../components/Analytics';
import { API_BASE } from '../lib/api';
import { clampDescription, clampTitle, getSiteUrl } from '../lib/seo';

export const dynamic = 'force-dynamic';

export const viewport = {
  themeColor: '#0a1526',
  viewportFit: 'cover',
};

export async function generateMetadata() {
  const siteUrl = getSiteUrl();
  let siteTitle = 'Qorvexa';
  let defaultDesc =
    'Project-based virtual internships with 3 GitHub & YouTube phases and QR-verified certificates.';
  let googleVerification = '';

  try {
    const res = await fetch(`${API_BASE}/public/settings`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(1200),
    });
    if (res.ok) {
      const s = await res.json();
      if (s.siteTitle) siteTitle = s.siteTitle;
      if (s.defaultMetaDescription) defaultDesc = s.defaultMetaDescription;
      if (s.googleSiteVerification) googleVerification = s.googleSiteVerification;
    }
  } catch {
    // fallback to defaults
  }

  const meta = {
    metadataBase: new URL(siteUrl),
    title: clampTitle(siteTitle),
    description: clampDescription(defaultDesc),
    manifest: '/manifest.json',
    icons: {
      icon: '/icon.svg?v=3',
      apple: '/icon.svg?v=3',
    },
    openGraph: {
      title: clampTitle(siteTitle),
      description: clampDescription(defaultDesc),
      url: siteUrl,
      siteName: siteTitle,
      locale: 'en_IN',
      type: 'website',
      images: [
        {
          url: `${siteUrl}/og-image.png`,
          secureUrl: `${siteUrl}/og-image.png`,
          type: 'image/png',
          width: 1200,
          height: 630,
          alt: `${siteTitle} — Project-Based Virtual Internships`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: clampTitle(siteTitle),
      description: clampDescription(defaultDesc),
      images: [`${siteUrl}/og-image.png`],
    },
  };

  if (googleVerification) {
    meta.verification = { google: googleVerification };
  }

  return meta;
}

const SPLASH_BOOT_SCRIPT =
  "(function(){try{if(location.pathname==='/'&&sessionStorage.getItem('qorvexa_intro_seen')!=='1'){var r=document.documentElement;r.classList.add('qrx-splash-active');setTimeout(function(){r.classList.remove('qrx-splash-active');},3200);}}catch(e){}})();";

export default async function RootLayout({ children }) {
  const hdrs = await headers();
  const nonce = hdrs.get('x-nonce') || undefined;
  let apiOrigin = '';
  try {
    apiOrigin = new URL(API_BASE).origin;
  } catch {
    apiOrigin = '';
  }

  return (
    <html lang="en" className={`${plusJakarta.variable} ${spaceGrotesk.variable}`}>
      <head>
        {apiOrigin && <link rel="preconnect" href={apiOrigin} crossOrigin="anonymous" />}
        {apiOrigin && <link rel="dns-prefetch" href={apiOrigin} />}
        <script
          nonce={nonce}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: SPLASH_BOOT_SCRIPT }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[10000] focus:bg-[#0a1526] focus:text-white focus:px-4 focus:py-2 focus:rounded-lg focus:text-sm focus:font-bold focus:shadow-xl"
        >
          Skip to main content
        </a>
        <Navbar />
        <main id="main-content" tabIndex={-1} className="flex-1 min-h-[calc(100dvh-4rem)] w-full max-w-6xl mx-auto px-3 sm:px-4 pt-3 sm:pt-8 pb-16 sm:pb-24 md:pb-8 focus:outline-none">{children}</main>
        <Footer />
        <CookieConsentBanner />
        <ToastContainer />
        <ServiceWorkerRegister />
        <Analytics />
      </body>
    </html>
  );
}
