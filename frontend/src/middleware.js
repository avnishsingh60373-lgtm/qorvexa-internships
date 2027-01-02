import { NextResponse } from 'next/server';

function buildCsp(nonce, isProd) {
  const directives = [
    "default-src 'self'",
    isProd
      ? `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://checkout.razorpay.com https://www.googletagmanager.com`
      : `script-src 'self' 'nonce-${nonce}' 'unsafe-eval' https://checkout.razorpay.com https://www.googletagmanager.com`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https: http://localhost:5000 http://127.0.0.1:5000 https://www.google-analytics.com",
    "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://api.razorpay.com https://checkout.razorpay.com",
    "connect-src 'self' https: http://localhost:5000 http://127.0.0.1:5000 https://www.google-analytics.com https://region1.google-analytics.com",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ];
  if (isProd) {
    directives.push('upgrade-insecure-requests');
  }
  return directives.join('; ');
}

export function middleware(request) {
  const isProd = process.env.NODE_ENV === 'production';

  if (isProd) {
    const siteUrlRaw = process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || '';
    if (siteUrlRaw.startsWith('https://')) {
      try {
        const canonical = new URL(siteUrlRaw);
        if (canonical.hostname !== 'localhost' && canonical.hostname !== '127.0.0.1') {
          const reqProto =
            request.headers.get('x-forwarded-proto') ||
            request.nextUrl.protocol.replace(':', '');
          const reqHost = (request.headers.get('host') || request.nextUrl.host).toLowerCase();

          const needsHttps = reqProto !== 'https';
          const needsHostRedirect =
            reqHost !== canonical.host.toLowerCase() &&
            (reqHost === `www.${canonical.host.toLowerCase()}` ||
              `www.${reqHost}` === canonical.host.toLowerCase());

          if (needsHttps || needsHostRedirect) {
            const target = request.nextUrl.clone();
            target.protocol = 'https:';
            target.host = canonical.host;
            return NextResponse.redirect(target, 301);
          }
        }
      } catch {
        // Ignore malformed SITE_URL
      }
    }
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const cspHeader = buildCsp(nonce, isProd);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', cspHeader);

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });
  response.headers.set('Content-Security-Policy', cspHeader);
  return response;
}

export const config = {
  matcher: [
    {
      source:
        '/((?!_next/static|_next/image|favicon.ico|og-image.png|q-logo.png|icon.svg|admin-icon.svg|manifest.json|sw.js|robots.txt|sitemap.xml|llms.txt).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
