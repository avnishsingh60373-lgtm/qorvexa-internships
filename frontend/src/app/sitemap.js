import { API_BASE } from '../lib/api';
import { getSiteUrl } from '../lib/seo';

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes = [
    '/',
    '/internships',
    '/leaderboard',
    '/blog',
    '/how-it-works',
    '/verify',
    '/about',
    '/contact',
    '/faq',
    '/privacy',
    '/terms',
    '/refund-policy',
    '/cookies',
    '/data-deletion',
    '/licenses',
  ].map((route) => ({
    url: `${siteUrl}${route}`,
    lastModified: now,
    changeFrequency: route === '/' || route === '/internships' ? 'daily' : 'weekly',
    priority: route === '/' ? 1.0 : route === '/internships' ? 0.9 : 0.7,
  }));

  let internshipEntries = [];
  let blogEntries = [];

  try {
    const [intRes, blogRes] = await Promise.all([
      fetch(`${API_BASE}/public/internships?limit=500`, { cache: 'no-store' }),
      fetch(`${API_BASE}/public/blogs`, { cache: 'no-store' }),
    ]);

    if (intRes.ok) {
      const intData = await intRes.json();
      internshipEntries = (intData.internships || []).map((item) => ({
        url: `${siteUrl}/internships/${item.slug}`,
        lastModified: item.updatedAt ? new Date(item.updatedAt) : now,
        changeFrequency: 'weekly',
        priority: 0.8,
      }));
    }

    if (blogRes.ok) {
      const blogData = await blogRes.json();
      blogEntries = (blogData.posts || []).map((post) => ({
        url: `${siteUrl}/blog/${post.slug}`,
        lastModified: post.updatedAt ? new Date(post.updatedAt) : now,
        changeFrequency: 'weekly',
        priority: 0.7,
      }));
    }
  } catch {
    // Fallback to static routes if API is unreachable during build
  }

  return [...staticRoutes, ...internshipEntries, ...blogEntries];
}
