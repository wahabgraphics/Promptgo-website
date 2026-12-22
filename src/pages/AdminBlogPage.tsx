import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  PlusCircle,
  Pencil,
  Trash2,
  Eye,
  Crown,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  X
} from 'lucide-react';
import { BlogFaq, BlogPost, BlogStatus } from '../types';
import {
  fetchAllBlogPostsForAdmin,
  saveBlogPostToFirestore,
  deleteBlogPostFromFirestore,
  slugify
} from '../services/blogService';
import { BLOG_CATEGORIES } from '../data/blogSeedData';
import { MarkdownContent } from '../components/MarkdownContent';

const inputClass =
  'w-full border border-zinc-300 bg-zinc-50 rounded-xl px-4 py-3 text-sm text-zinc-900 focus:outline-none focus:border-zinc-900 focus:bg-white transition';
const labelClass = 'block text-xs font-bold text-zinc-700 mb-1.5 uppercase tracking-wider';

interface BlogFormState {
  id: string;
  title: string;
  slug: string;
  slugTouched: boolean;
  excerpt: string;
  category: string;
  cover_image: string;
  content: string;
  author: string;
  status: BlogStatus;
  is_premium: boolean;
  meta_title: string;
  meta_description: string;
  tags: string;
  published_at: string;
  faq?: BlogFaq[];
  is_seed: boolean;
}

const emptyForm = (): BlogFormState => ({
  id: '',
  title: '',
  slug: '',
  slugTouched: false,
  excerpt: '',
  category: BLOG_CATEGORIES[0],
  cover_image: '',
  content: '',
  author: 'AI Prompt Hub Team',
  status: 'draft',
  is_premium: false,
  meta_title: '',
  meta_description: '',
  tags: '',
  published_at: new Date().toISOString(),
  is_seed: false
});

const postToForm = (post: BlogPost): BlogFormState => ({
  id: post.id,
  title: post.title,
  slug: post.slug,
  slugTouched: true,
  excerpt: post.excerpt,
  category: post.category,
  cover_image: post.cover_image,
  content: post.content,
  author: post.author || 'AI Prompt Hub Team',
  status: post.status,
  is_premium: post.is_premium,
  meta_title: post.meta_title || '',
  meta_description: post.meta_description || '',
  tags: (post.tags || []).join(', '),
  published_at: post.published_at,
  faq: post.faq,
  is_seed: Boolean(post.is_seed)
});

export const AdminBlogPage: React.FC = () => {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<BlogFormState | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadPosts = async () => {
    setLoading(true);
    try {
      setPosts(await fetchAllBlogPostsForAdmin());
    } catch (err) {
      console.error('Error loading blog posts in Admin:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const updateForm = (patch: Partial<BlogFormState>) => {
    setForm((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const handleTitleChange = (title: string) => {
    setForm((prev) =>
      prev
        ? { ...prev, title, slug: prev.slugTouched ? prev.slug : slugify(title) }
        : prev
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    if (!form.title.trim() || !form.content.trim()) {
      setStatusMessage({ type: 'error', text: 'Title and content are required.' });
      return;
    }
    setSaving(true);
    setStatusMessage(null);
    try {
      const slug = slugify(form.slug || form.title);
      const words = form.content.split(/\s+/).filter(Boolean).length;
      const post: BlogPost = {
        id: form.id || `blog-${slug}`,
        title: form.title.trim(),
        slug,
        excerpt: form.excerpt.trim(),
        category: form.category,
        cover_image: form.cover_image.trim(),
        content: form.content,
        author: form.author.trim() || 'AI Prompt Hub Team',
        status: form.status,
        is_premium: form.is_premium,
        meta_title: form.meta_title.trim() || undefined,
        meta_description: form.meta_description.trim() || undefined,
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        read_time: `${Math.max(1, Math.round(words / 200))} min read`,
        faq: form.faq,
        published_at: form.published_at || new Date().toISOString(),
        is_seed: form.is_seed
      };
      await saveBlogPostToFirestore(post);
      setStatusMessage({
        type: 'success',
        text:
          form.status === 'published'
            ? `Published. Live at /blog/${slug}`
            : 'Saved as draft. It will not appear on the public blog until published.'
      });
      setForm(null);
      setShowPreview(false);
      await loadPosts();
    } catch (err) {
      console.error('Error saving blog post:', err);
      setStatusMessage({
        type: 'error',
        text: 'Could not save the post. Check that the updated Firestore rules (blogs collection) are deployed and you are signed in as admin.'
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (post: BlogPost) => {
    try {
      await deleteBlogPostFromFirestore(post.id);
      setConfirmDeleteId(null);
      setStatusMessage({ type: 'success', text: `Deleted "${post.title}".` });
      await loadPosts();
    } catch (err) {
      console.error('Error deleting blog post:', err);
      setStatusMessage({ type: 'error', text: 'Could not delete the post.' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-zinc-900 tracking-tight flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#2563eb]" />
            Blog Posts
          </h2>
          <p className="text-xs text-zinc-500 mt-1">
            Posts publish to the Firestore <code className="font-mono">blogs</code> collection and
            appear at <span className="font-semibold">/blog</span>. Seed posts ship in code and can
            be edited here; saving one creates its Firestore copy.
          </p>
        </div>
        <button
          onClick={() => {
            setForm(emptyForm());
            setShowPreview(false);
            setStatusMessage(null);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#2563eb] hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/25 transition cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          New Blog Post
        </button>
      </div>

      {statusMessage && (
        <div
          className={`p-4 rounded-2xl border text-xs font-semibold flex items-start gap-2 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700'
              : 'bg-red-500/10 border-red-500/30 text-red-600'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {form && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-sm space-y-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-zinc-900">
              {form.id ? 'Edit Blog Post' : 'New Blog Post'}
              {form.is_seed && (
                <span className="ml-2 px-2 py-0.5 rounded-full bg-zinc-100 border border-zinc-200 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Seed post
                </span>
              )}
            </h3>
            <button
              type="button"
              onClick={() => setForm(null)}
              className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-500 cursor-pointer"
              aria-label="Close editor"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <label className={labelClass}>Title *</label>
            <input
              value={form.title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="15 Funny Talking Animal AI Video Prompts (Copy-Paste)"
              className={inputClass}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className={labelClass}>Slug (URL)</label>
              <input
                value={form.slug}
                onChange={(e) => updateForm({ slug: e.target.value, slugTouched: true })}
                placeholder="funny-talking-animal-ai-video-prompts"
                className={inputClass}
              />
              <p className="text-[11px] text-zinc-400 mt-1">Live URL: /blog/{form.slug || 'your-slug'}</p>
            </div>
            <div>
              <label className={labelClass}>Category</label>
              <select
                value={form.category}
                onChange={(e) => updateForm({ category: e.target.value })}
                className={inputClass}
              >
                {BLOG_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                {!BLOG_CATEGORIES.includes(form.category) && (
                  <option value={form.category}>{form.category}</option>
                )}
              </select>
            </div>
          </div>

          <div>
            <label className={labelClass}>Excerpt</label>
            <textarea
              value={form.excerpt}
              onChange={(e) => updateForm({ excerpt: e.target.value })}
              placeholder="One or two sentences shown on the blog index and at the top of the article."
              rows={2}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className={labelClass}>Cover Image URL</label>
              <input
                value={form.cover_image}
                onChange={(e) => updateForm({ cover_image: e.target.value })}
                placeholder="https://images.unsplash.com/..."
                className={inputClass}
              />
              {form.cover_image && (
                <img
                  src={form.cover_image}
                  alt="Cover preview"
                  className="mt-2 w-full aspect-[16/9] object-cover rounded-xl border border-zinc-200"
                />
              )}
            </div>
            <div className="space-y-5">
              <div>
                <label className={labelClass}>Author</label>
                <input
                  value={form.author}
                  onChange={(e) => updateForm({ author: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Tags (comma separated)</label>
                <input
                  value={form.tags}
                  onChange={(e) => updateForm({ tags: e.target.value })}
                  placeholder="veo 3 prompts, tiktok, comedy"
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className={`${labelClass} mb-0`}>Content (Markdown) *</label>
              <button
                type="button"
                onClick={() => setShowPreview(!showPreview)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563eb] hover:underline cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                {showPreview ? 'Hide Preview' : 'Preview'}
              </button>
            </div>
            <textarea
              value={form.content}
              onChange={(e) => updateForm({ content: e.target.value })}
              placeholder={'## Introduction\n\nWrite the post here. Use ## for headings, - for lists, and ``` fences for copyable prompts.'}
              rows={16}
              className={`${inputClass} font-mono text-[13px] leading-relaxed`}
              required
            />
            <p className="text-[11px] text-zinc-400 mt-1">
              Markdown supported: ## headings, **bold**, lists, links, and ``` code fences (shown
              with a Copy button). Raw HTML is shown as text, never executed.
            </p>
            {showPreview && (
              <div className="mt-4 border border-zinc-200 rounded-2xl p-6 bg-[#fafafa] max-h-[480px] overflow-y-auto">
                <MarkdownContent content={form.content || '_Nothing to preview yet._'} />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className={labelClass}>Meta Title (SEO)</label>
              <input
                value={form.meta_title}
                onChange={(e) => updateForm({ meta_title: e.target.value })}
                placeholder="Defaults to the post title"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Meta Description (SEO)</label>
              <input
                value={form.meta_description}
                onChange={(e) => updateForm({ meta_description: e.target.value })}
                placeholder="Defaults to the excerpt"
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div>
              <label className={labelClass}>Status</label>
              <select
                value={form.status}
                onChange={(e) => updateForm({ status: e.target.value as BlogStatus })}
                className={inputClass}
              >
                <option value="draft">Draft (hidden)</option>
                <option value="published">Published (live)</option>
              </select>
            </div>
            <label className="flex items-center gap-2.5 mt-5 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_premium}
                onChange={(e) => updateForm({ is_premium: e.target.checked })}
                className="w-4 h-4 accent-[#2563eb]"
              />
              <span className="text-xs font-bold text-zinc-700 inline-flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-amber-500" />
                VIP only (Premium gate)
              </span>
            </label>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-3 bg-[#2563eb] hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl text-sm font-bold shadow-md shadow-blue-600/25 transition cursor-pointer"
            >
              {saving ? 'Saving...' : form.status === 'published' ? 'Save & Publish' : 'Save Draft'}
            </button>
            <button
              type="button"
              onClick={() => setForm(null)}
              className="px-5 py-3 border border-zinc-300 rounded-xl text-sm font-bold text-zinc-700 hover:bg-zinc-50 transition cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-zinc-200 rounded-3xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 text-center flex flex-col items-center gap-3">
            <RefreshCw className="w-7 h-7 text-[#2563eb] animate-spin" />
            <p className="text-sm font-semibold text-zinc-500">Loading blog posts...</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="py-16 text-center text-sm text-zinc-500">No blog posts yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-[11px] uppercase tracking-wider text-zinc-500">
                  <th className="px-5 py-3.5 font-bold">Post</th>
                  <th className="px-5 py-3.5 font-bold">Category</th>
                  <th className="px-5 py-3.5 font-bold">Status</th>
                  <th className="px-5 py-3.5 font-bold">Access</th>
                  <th className="px-5 py-3.5 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {posts.map((post) => (
                  <tr key={post.id} className="border-b border-zinc-100 last:border-0 hover:bg-zinc-50/60">
                    <td className="px-5 py-4">
                      <div className="text-sm font-bold text-zinc-900 leading-snug">{post.title}</div>
                      <div className="text-[11px] text-zinc-400 mt-0.5">
                        /blog/{post.slug}
                        {post.is_seed && ' · seed (in code)'}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs font-semibold text-zinc-600">{post.category}</td>
                    <td className="px-5 py-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          post.status === 'published'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-zinc-100 text-zinc-500'
                        }`}
                      >
                        {post.status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {post.is_premium ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-700 text-[10px] font-black uppercase tracking-wider">
                          <Crown className="w-3 h-3" /> VIP
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-blue-50 text-[#2563eb] text-[10px] font-black uppercase tracking-wider">
                          Free
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/blog/${post.slug}`}
                          target="_blank"
                          className="p-2 rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 transition"
                          aria-label={`View ${post.title}`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          onClick={() => {
                            setForm(postToForm(post));
                            setShowPreview(false);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="p-2 rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 transition cursor-pointer"
                          aria-label={`Edit ${post.title}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {post.is_seed ? (
                          <span
                            className="p-2 rounded-lg border border-zinc-100 text-zinc-300"
                            title="Seed posts live in code; edit and save to create a Firestore copy, or remove from src/data/blogSeedData.ts"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </span>
                        ) : confirmDeleteId === post.id ? (
                          <>
                            <button
                              onClick={() => handleDelete(post)}
                              className="px-3 py-2 rounded-lg bg-red-600 text-white text-[11px] font-bold hover:bg-red-700 transition cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                            <button
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-3 py-2 rounded-lg border border-zinc-200 text-[11px] font-bold text-zinc-600 hover:bg-zinc-100 transition cursor-pointer"
                            >
                              Keep
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => setConfirmDeleteId(post.id)}
                            className="p-2 rounded-lg border border-zinc-200 text-zinc-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition cursor-pointer"
                            aria-label={`Delete ${post.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
