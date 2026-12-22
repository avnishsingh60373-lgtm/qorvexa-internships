import Link from 'next/link';
import { notFound } from 'next/navigation';
import Breadcrumbs from '../../../components/Breadcrumbs';
import { API_BASE } from '../../../lib/api';
import { buildMetadata, getSiteUrl } from '../../../lib/seo';

export const dynamic = 'force-dynamic';

async function getPost(slug) {
  try {
    const res = await fetch(`${API_BASE}/public/blogs/${encodeURIComponent(slug)}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.post || null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) {
    return buildMetadata({
      title: 'Blog Article | Qorvexa Internships',
      description: 'Read internship guides and articles on Qorvexa Internships.',
      path: `/blog/${slug}`,
    });
  }
  return buildMetadata({
    title: `${post.title} | Qorvexa`,
    description: post.metaDescription,
    path: `/blog/${post.slug}`,
    type: 'article',
  });
}

export default async function BlogDetailPage({ params }) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  const siteUrl = getSiteUrl();
  const blogJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.metaDescription,
    datePublished: post.publishedAt || post.createdAt,
    dateModified: post.updatedAt || post.createdAt,
    author: { '@type': 'Person', name: post.author || 'Qorvexa Team' },
    publisher: { '@type': 'Organization', name: 'Qorvexa Internships', url: siteUrl },
    mainEntityOfPage: `${siteUrl}/blog/${post.slug}`,
  };

  return (
    <article className="max-w-3xl space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogJsonLd) }}
      />
      <Breadcrumbs items={[{ label: 'Blog', href: '/blog' }, { label: post.title }]} />

      <div className="bg-white border border-slate-200 rounded p-6 space-y-4">
        <p className="text-xs text-slate-500">
          {new Date(post.publishedAt || post.createdAt).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })}{' '}
          • By {post.author}
        </p>
        <h1 className="text-2xl md:text-3xl font-bold">{post.title}</h1>
        <p className="text-sm text-slate-600 italic">{post.metaDescription}</p>
        <div className="border-t border-slate-100 pt-4 text-sm text-slate-800 leading-relaxed whitespace-pre-line">
          {post.content}
        </div>
      </div>

      <div className="flex gap-4 text-sm">
        <Link href="/blog" className="text-blue-700 hover:underline">
          ← All Blog Articles
        </Link>
        <Link href="/internships" className="text-blue-700 hover:underline">
          Browse Internships →
        </Link>
      </div>
    </article>
  );
}
