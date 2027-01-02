import Script from 'next/script';
import { headers } from 'next/headers';

const GA_ID = process.env.NEXT_PUBLIC_GA_ID || '';

export default async function Analytics() {
  if (!GA_ID || !/^G-[A-Z0-9]+$/i.test(GA_ID)) {
    return null;
  }

  const hdrs = await headers();
  const nonce = hdrs.get('x-nonce') || undefined;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        strategy="afterInteractive"
        nonce={nonce}
      />
      <Script id="qorvexa-ga4" strategy="afterInteractive" nonce={nonce}>
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${GA_ID}', { anonymize_ip: true });
        `}
      </Script>
    </>
  );
}
