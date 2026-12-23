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
import { API_BASE } from '../lib/api';
import { clampDescription, clampTitle, getSiteUrl } from '../lib/seo';

export async function generateMetadata() {
  const siteUrl = getSiteUrl();
  let siteTitle = 'Qorvexa Internships';
  let defaultDesc =
    'Project-based virtual internships with 3 GitHub & YouTube phases and QR-verified certificates.';
  let googleVerification = '';

  try {
    const res = await fetch(`${API_BASE}/public/settings`, { next: { revalidate: 30 } });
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
      icon: '/icon.svg',
      apple: '/icon.svg',
    },
    openGraph: {
      title: clampTitle(siteTitle),
      description: clampDescription(defaultDesc),
      url: siteUrl,
      siteName: siteTitle,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: clampTitle(siteTitle),
      description: clampDescription(defaultDesc),
    },
  };

  if (googleVerification) {
    meta.verification = { google: googleVerification };
  }

  return meta;
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${spaceGrotesk.variable}`}>
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <Navbar />
        <main className="flex-1 min-h-[calc(100dvh-4rem)] w-full max-w-6xl mx-auto px-4 py-8">{children}</main>
        <Footer />
        <ToastContainer />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
