import Link from 'next/link';
import Breadcrumbs from '../../components/Breadcrumbs';
import { API_BASE } from '../../lib/api';
import { buildMetadata } from '../../lib/seo';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  return buildMetadata({
    title: 'Internship Blog & Guides | Qorvexa Internships',
    description:
      'Read guides, project tutorials, and career tips for Python, Web Dev, Machine Learning, and virtual internships.',
    path: '/blog',
  });
}

async function getPosts() {
  try {
    const res = await fetch(`${API_BASE}/public/blogs`, { next: { revalidate: 30 } });
    if (!res.ok) return [];
    const data = await res.json();
    return data.posts || [];
  } catch {
    return [];
  }
}

export default async function BlogListPage() {
  const posts = await getPosts();

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <Breadcrumbs items={[{ label: 'Blog' }]} />
        <h1 className="text-2xl font-bold mb-1">Qorvexa Internship Blog</h1>
        <p className="text-sm text-slate-600">
          Practical guides on building 3-phase internship projects, GitHub portfolios, and
          technical interviews.
        </p>
      </div>

      {posts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded p-6 text-sm text-slate-600">
          No articles published yet.{' '}
          <Link href="/internships" className="text-blue-700 hover:underline">
            Browse Internships →
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <article key={post._id} className="bg-white border border-slate-200 rounded p-5 space-y-2">
              <p className="text-xs text-slate-500">
                {new Date(post.publishedAt || post.createdAt).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}{' '}
                • {post.author}
              </p>
              <h2 className="text-lg font-bold">
                <Link href={`/blog/${post.slug}`} className="hover:text-blue-700">
                  {post.title}
                </Link>
              </h2>
              <p className="text-sm text-slate-600">{post.metaDescription}</p>
              <Link href={`/blog/${post.slug}`} className="inline-block text-sm text-blue-700 hover:underline">
                Read Article →
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
