import { NextResponse } from 'next/server';

export function middleware(request) {
  if (process.env.NODE_ENV !== 'production') {
    return NextResponse.next();
  }

  const siteUrlRaw = process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || '';
  if (!siteUrlRaw.startsWith('https://')) {
    return NextResponse.next();
  }

  try {
    const canonical = new URL(siteUrlRaw);
    if (canonical.hostname === 'localhost' || canonical.hostname === '127.0.0.1') {
      return NextResponse.next();
    }

    const reqProto = request.headers.get('x-forwarded-proto') || request.nextUrl.protocol.replace(':', '');
    const reqHost = (request.headers.get('host') || request.nextUrl.host).toLowerCase();

    const needsHttps = reqProto !== 'https';
    const needsHostRedirect =
      reqHost !== canonical.host.toLowerCase() &&
      (reqHost === `www.${canonical.host.toLowerCase()}` || `www.${reqHost}` === canonical.host.toLowerCase());

    if (needsHttps || needsHostRedirect) {
      const target = request.nextUrl.clone();
      target.protocol = 'https:';
      target.host = canonical.host;
      return NextResponse.redirect(target, 301);
    }
  } catch {
    // Ignore malformed SITE_URL
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
