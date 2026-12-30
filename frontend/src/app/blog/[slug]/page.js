import Link from 'next/link';
import { notFound } from 'next/navigation';
import Breadcrumbs from '../../../components/Breadcrumbs';
import { API_BASE } from '../../../lib/api';
import { buildMetadata, getSiteUrl } from '../../../lib/seo';

export const revalidate = 30;

async function getPost(slug) {
  try {
    const res = await fetch(`${API_BASE}/public/blogs/${encodeURIComponent(slug)}`, {
      next: { revalidate: 30 },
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
      title: 'Qorvexa Internships | Blog Article',
      description: 'Read internship guides and articles on Qorvexa Internships.',
      path: `/blog/${slug}`,
    });
  }
  return buildMetadata({
    title: `Qorvexa Internships | ${post.title}`,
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
    <article className="max-w-3xl mx-auto space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogJsonLd).replace(/</g, '\\u003c') }}
      />
      <Breadcrumbs items={[{ label: 'Blog', href: '/blog' }, { label: post.title }]} />

      <div className="bg-white border border-cyan-100 rounded-xl p-6 space-y-4 shadow-xs">
        <p className="text-xs text-slate-500">
          {new Date(post.publishedAt || post.createdAt).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })}{' '}
          • By {post.author}
        </p>
        <h1 className="text-2xl md:text-3xl font-bold text-[#0e2a33]">{post.title}</h1>
        <p className="text-sm text-slate-600 italic">{post.metaDescription}</p>
        <div className="border-t border-cyan-100 pt-4 text-sm text-slate-800 leading-relaxed whitespace-pre-line">
          {post.content}
        </div>
      </div>

      <div className="flex flex-wrap gap-3 text-sm">
        <Link href="/blog" className="inline-flex items-center bg-white border border-cyan-200 text-cyan-800 px-4 py-2 rounded-lg font-medium hover:bg-cyan-50">
          ← All Blog Articles
        </Link>
        <Link href="/internships" className="inline-flex items-center bg-cyan-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-cyan-700 shadow-xs">
          Browse Internships →
        </Link>
      </div>
    </article>
  );
}
