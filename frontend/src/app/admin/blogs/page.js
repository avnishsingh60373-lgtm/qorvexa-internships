'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { apiFetch } from '../../../lib/api';

const EMPTY_BLOG = {
  title: '',
  slug: '',
  metaDescription: '',
  content: '',
  author: 'Qorvexa Team',
  isPublished: true,
};

function toSlug(s) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function AdminBlogsPage() {
  const [posts, setPosts] = useState([]);
  const [form, setForm] = useState(EMPTY_BLOG);
  const [editingId, setEditingId] = useState('');
  const [seeding, setSeeding] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function loadPosts() {
    try {
      const d = await apiFetch('/admin/blogs');
      setPosts(d.posts || []);
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    loadPosts();
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      if (editingId) {
        const res = await apiFetch(`/admin/blogs/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        setMsg(res.message);
      } else {
        const res = await apiFetch('/admin/blogs', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        setMsg(res.message);
      }
      setForm(EMPTY_BLOG);
      setEditingId('');
      await loadPosts();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this blog post?')) return;
    setMsg('');
    setErr('');
    try {
      const res = await apiFetch(`/admin/blogs/${id}`, { method: 'DELETE' });
      setMsg(res.message);
      await loadPosts();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function handleSeedDefaults() {
    setSeeding(true);
    setMsg('');
    setErr('');
    try {
      const res = await apiFetch('/admin/blogs/seed-defaults', { method: 'POST' });
      setMsg(res.message);
      await loadPosts();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setSeeding(false);
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Blog Articles ({posts.length})</h1>
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeedDefaults}
            className="qrx-btn-coral-luxe px-4 py-2 rounded-xl text-xs sm:text-sm font-bold disabled:opacity-50 cursor-pointer"
          >
            {seeding ? 'Publishing 8 Blogs...' : '+ Add 8 Starter SEO Blogs'}
          </button>
        </div>
        {err && <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded">{err}</p>}
        {msg && <p className="text-sm text-green-700 bg-green-50 border border-green-200 p-3 rounded">{msg}</p>}

        <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded p-5 space-y-3 text-sm">
          <h2 className="font-bold text-base">{editingId ? 'Edit Article' : 'Publish New Article'}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Title</label>
              <input
                type="text"
                required
                placeholder="e.g. Python internship for beginners"
                value={form.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    title,
                    slug: editingId ? prev.slug : toSlug(title),
                  }));
                }}
                className="w-full border border-slate-300 rounded px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">URL Slug (/blog/...)</label>
              <input
                type="text"
                required
                placeholder="python-internship-for-beginners"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                className="w-full border border-slate-300 rounded px-3 py-2 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium mb-1">Meta Description (max 160 chars)</label>
            <input
              type="text"
              required
              maxLength={160}
              value={form.metaDescription}
              onChange={(e) => setForm({ ...form, metaDescription: e.target.value })}
              className="w-full border border-slate-300 rounded px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-medium mb-1">Article Content</label>
            <textarea
              rows={6}
              required
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className="w-full border border-slate-300 rounded px-3 py-2"
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isPublished}
              onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
            />
            <span>Published (visible publicly &amp; in sitemap.xml)</span>
          </label>

          <div className="flex gap-2">
            <button type="submit" className="bg-cyan-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-cyan-700 cursor-pointer shadow-xs">
              {editingId ? 'Update Article' : 'Publish Article'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId('');
                  setForm(EMPTY_BLOG);
                }}
                className="border border-slate-300 px-4 py-2 rounded cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="bg-white border border-slate-200 rounded overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
              <tr>
                <th className="p-3">S.No.</th>
                <th className="p-3">Title</th>
                <th className="p-3">URL Slug</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {posts.map((p, idx) => (
                <tr key={p._id} className="border-b border-slate-100 hover:bg-slate-50/70">
                  <td className="p-3 text-slate-500 font-medium">{idx + 1}</td>
                  <td className="p-3 font-medium">{p.title}</td>
                  <td className="p-3 font-mono text-xs">/blog/{p.slug}</td>
                  <td className="p-3 text-xs">{p.isPublished ? 'Published' : 'Draft'}</td>
                  <td className="p-3 flex gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(p._id);
                        setForm({
                          title: p.title,
                          slug: p.slug,
                          metaDescription: p.metaDescription,
                          content: p.content,
                          author: p.author || 'Qorvexa Team',
                          isPublished: p.isPublished,
                        });
                      }}
                      className="bg-cyan-50 border border-cyan-200 text-cyan-800 px-2.5 py-1 rounded-md hover:bg-cyan-100 cursor-pointer font-medium"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p._id)}
                      className="bg-red-50 border border-red-200 text-red-700 px-2.5 py-1 rounded-md hover:bg-red-100 cursor-pointer font-medium"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
