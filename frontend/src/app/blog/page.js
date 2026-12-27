import Link from 'next/link';
import Breadcrumbs from '../../components/Breadcrumbs';
import { API_BASE } from '../../lib/api';
import { buildMetadata } from '../../lib/seo';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  return buildMetadata({
    title: 'Qorvexa Internships | Internship Blog & Guides',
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
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <Breadcrumbs items={[{ label: 'Blog' }]} />
        <h1 className="text-2xl font-bold text-[#0e2a33] mb-1">Qorvexa Internship Blog</h1>
        <p className="text-sm text-slate-600">
          Practical guides on building 3-phase internship projects, GitHub portfolios, and
          technical interviews.
        </p>
      </div>

      {posts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 text-sm text-slate-600 space-y-3 shadow-xs qrx-ent-fade-up">
          <p>No articles published yet.</p>
          <Link href="/internships" className="inline-flex items-center qrx-btn-coral px-5 py-2 rounded-full font-semibold">
            Browse Internships →
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post, idx) => (
            <article key={post._id} className={`bg-white border border-slate-200 rounded-2xl p-5 space-y-2.5 shadow-xs qrx-card-interactive qrx-grid-item-${(idx % 10) + 1}`}>
              <p className="text-xs text-slate-500">
                {new Date(post.publishedAt || post.createdAt).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}{' '}
                • {post.author}
              </p>
              <h2 className="text-lg font-bold text-[#0a1526]">
                <Link href={`/blog/${post.slug}`} className="hover:text-[#f05a40]">
                  {post.title}
                </Link>
              </h2>
              <p className="text-sm text-slate-600">{post.metaDescription}</p>
              <Link href={`/blog/${post.slug}`} className="inline-flex items-center bg-[#0a1526] text-white px-4 py-1.5 rounded-full text-xs font-semibold hover:bg-[#f05a40]">
                Read Article →
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
