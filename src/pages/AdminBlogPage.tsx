import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  X,
  Bold,
  Italic,
  Link2,
  Image as ImageIcon,
  List,
  ListOrdered,
  Quote,
  Code2,
  Table2,
  Minus,
  Heading2,
  Heading3,
  XCircle,
  Search,
  Megaphone
} from 'lucide-react';
import { BlogFaq, BlogPost, BlogStatus } from '../types';
import {
  fetchAllBlogPostsForAdmin,
  saveBlogPostToFirestore,
  deleteBlogPostFromFirestore,
  slugify
} from '../services/blogService';
import { BLOG_CATEGORIES } from '../data/blogSeedData';
import { MarkdownContent, countAdMarkers } from '../components/MarkdownContent';
import { BlogAdPlaceholder } from '../components/BlogAdSlot';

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
  focusKeyword: string;
  adsEnabled: boolean;
  adCode: string;
  tags: string;
  published_at: string;
  faq: BlogFaq[];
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
  focusKeyword: '',
  adsEnabled: false,
  adCode: '',
  tags: '',
  faq: [],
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
  focusKeyword: post.focusKeyword || '',
  adsEnabled: Boolean(post.adsEnabled),
  adCode: post.adCode || '',
  tags: (post.tags || []).join(', '),
  published_at: post.published_at,
  faq: (post.faq || []).map((f) => ({ ...f })),
  is_seed: Boolean(post.is_seed)
});

type SeoStatus = 'pass' | 'warn' | 'fail';
interface SeoCheck {
  label: string;
  status: SeoStatus;
  hint: string;
}

const countWords = (text: string): number => text.split(/\s+/).filter(Boolean).length;

/** Live SEO checklist + 0-100 score for the editor panel. */
const computeSeo = (form: BlogFormState): { score: number; checks: SeoCheck[]; words: number } => {
  const keyword = form.focusKeyword.trim().toLowerCase();
  const content = form.content || '';
  const lowerContent = content.toLowerCase();
  const words = countWords(content);
  const first100 = lowerContent.split(/\s+/).filter(Boolean).slice(0, 100).join(' ');
  const h2Lines = content.split('\n').filter((l) => /^##\s+/.test(l.trim()));
  const metaTitle = (form.meta_title.trim() || form.title.trim());
  const metaDesc = (form.meta_description.trim() || form.excerpt.trim());
  const hasInternalLink = /\]\((\/blog(\/[^)\s]*)?|\/|https?:\/\/(www\.)?viralprompts\.shop[^)\s]*)\)/.test(content);
  const hasImageWithAlt = /!\[[^\]]+\]\([^)\s]+\)/.test(content) || Boolean(form.cover_image.trim());
  const kw = (found: boolean): SeoStatus => (!keyword ? 'fail' : found ? 'pass' : 'fail');

  const checks: SeoCheck[] = [
    { label: 'Focus keyword set', status: keyword ? 'pass' : 'fail', hint: keyword ? `"${form.focusKeyword.trim()}"` : 'Add a focus keyword below' },
    { label: 'Keyword in title', status: kw(form.title.toLowerCase().includes(keyword)), hint: 'Use it naturally in the title' },
    { label: 'Keyword in slug (URL)', status: kw(Boolean(keyword) && (form.slug || slugify(form.title)).includes(slugify(keyword))), hint: `/blog/${form.slug || 'your-slug'}` },
    { label: 'Keyword in first 100 words', status: kw(first100.includes(keyword)), hint: 'Mention it early in the intro' },
    { label: 'Keyword in an H2 heading', status: kw(h2Lines.some((l) => l.toLowerCase().includes(keyword))), hint: 'Add it to at least one ## heading' },
    {
      label: 'Meta title length (30-60)',
      status: metaTitle.length >= 30 && metaTitle.length <= 60 ? 'pass' : metaTitle.length ? 'warn' : 'fail',
      hint: `${metaTitle.length} characters${form.meta_title.trim() ? '' : ' (from title)'}`
    },
    {
      label: 'Meta description length (120-160)',
      status: metaDesc.length >= 120 && metaDesc.length <= 160 ? 'pass' : metaDesc.length >= 50 ? 'warn' : 'fail',
      hint: `${metaDesc.length} characters${form.meta_description.trim() ? '' : ' (from excerpt)'}`
    },
    {
      label: 'Word count (800+ target)',
      status: words >= 800 ? 'pass' : words >= 400 ? 'warn' : 'fail',
      hint: `${words} words`
    },
    {
      label: 'At least 2 H2 headings',
      status: h2Lines.length >= 2 ? 'pass' : h2Lines.length === 1 ? 'warn' : 'fail',
      hint: `${h2Lines.length} H2 heading${h2Lines.length === 1 ? '' : 's'}`
    },
    { label: 'Internal link added', status: hasInternalLink ? 'pass' : 'fail', hint: 'Link to /blog, home, or another post' },
    { label: 'Image with alt text / cover image', status: hasImageWithAlt ? 'pass' : 'fail', hint: 'Insert an image or set a cover image' },
    {
      label: 'Excerpt filled',
      status: form.excerpt.trim().length >= 50 ? 'pass' : form.excerpt.trim() ? 'warn' : 'fail',
      hint: `${form.excerpt.trim().length} characters`
    },
    { label: 'Tags filled', status: form.tags.trim() ? 'pass' : 'fail', hint: 'Comma separated tags' }
  ];
  const points = checks.reduce((sum, c) => sum + (c.status === 'pass' ? 1 : c.status === 'warn' ? 0.5 : 0), 0);
  return { score: Math.round((points / checks.length) * 100), checks, words };
};

export const AdminBlogPage: React.FC = () => {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<BlogFormState | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const contentRef = useRef<HTMLTextAreaElement | null>(null);
  const seo = useMemo(() => (form ? computeSeo(form) : null), [form]);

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

  /** Insert/wrap Markdown at the textarea cursor or selection. */
  const insertMarkdown = (kind: string) => {
    if (!form) return;
    const ta = contentRef.current;
    const start = ta?.selectionStart ?? form.content.length;
    const end = ta?.selectionEnd ?? start;
    const selected = form.content.slice(start, end);
    let insert = '';
    let selectFrom = 0;
    let selectTo = 0;
    const wrap = (before: string, placeholder: string, after: string) => {
      const text = selected || placeholder;
      insert = `${before}${text}${after}`;
      selectFrom = before.length;
      selectTo = before.length + text.length;
    };
    switch (kind) {
      case 'h2': wrap('\n## ', 'Heading', '\n'); break;
      case 'h3': wrap('\n### ', 'Subheading', '\n'); break;
      case 'bold': wrap('**', 'bold text', '**'); break;
      case 'italic': wrap('*', 'italic text', '*'); break;
      case 'quote': wrap('\n> ', 'Quote', '\n'); break;
      case 'code': wrap('\n```\n', 'Paste the prompt here', '\n```\n'); break;
      case 'bullet': {
        const lines = (selected || 'List item').split('\n');
        insert = `\n${lines.map((l) => `- ${l.replace(/^[-*]\s+/, '')}`).join('\n')}\n`;
        selectFrom = 3; selectTo = insert.length - 1;
        break;
      }
      case 'numbered': {
        const lines = (selected || 'List item').split('\n');
        insert = `\n${lines.map((l, idx) => `${idx + 1}. ${l.replace(/^\d+[.)]\s+/, '')}`).join('\n')}\n`;
        selectFrom = 4; selectTo = insert.length - 1;
        break;
      }
      case 'link': {
        const url = window.prompt('Link URL (use /blog/... for internal links):', 'https://');
        if (!url) return;
        wrap('[', 'link text', `](${url.trim()})`);
        break;
      }
      case 'image': {
        const url = window.prompt('Image URL:', 'https://');
        if (!url) return;
        const alt = window.prompt('Alt text (describe the image for SEO):', selected || '');
        if (alt === null) return;
        insert = `\n![${alt.trim()}](${url.trim()})\n`;
        selectFrom = 3; selectTo = 3 + alt.trim().length;
        break;
      }
      case 'table':
        insert = '\n| Column 1 | Column 2 |\n| --- | --- |\n| Row 1 | Value |\n| Row 2 | Value |\n';
        selectFrom = 3; selectTo = 11;
        break;
      case 'ad': {
        // Ad placement marker on its own line; keep any selected text after it.
        insert = `\n\n[[adsterra]]\n\n${selected}`;
        selectFrom = selectTo = insert.length - selected.length;
        break;
      }
      case 'divider':
        insert = '\n---\n';
        selectFrom = selectTo = insert.length;
        break;
      default:
        return;
    }
    const next = form.content.slice(0, start) + insert + form.content.slice(end);
    updateForm({ content: next });
    requestAnimationFrame(() => {
      const el = contentRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(start + selectFrom, start + selectTo);
    });
  };

  const toolbarButtons: { kind: string; label: string; icon: React.ReactNode }[] = [
    { kind: 'h2', label: 'Heading (H2)', icon: <Heading2 className="w-4 h-4" /> },
    { kind: 'h3', label: 'Subheading (H3)', icon: <Heading3 className="w-4 h-4" /> },
    { kind: 'bold', label: 'Bold', icon: <Bold className="w-4 h-4" /> },
    { kind: 'italic', label: 'Italic', icon: <Italic className="w-4 h-4" /> },
    { kind: 'link', label: 'Insert link', icon: <Link2 className="w-4 h-4" /> },
    { kind: 'image', label: 'Insert image (URL + alt text)', icon: <ImageIcon className="w-4 h-4" /> },
    { kind: 'bullet', label: 'Bullet list', icon: <List className="w-4 h-4" /> },
    { kind: 'numbered', label: 'Numbered list', icon: <ListOrdered className="w-4 h-4" /> },
    { kind: 'quote', label: 'Quote', icon: <Quote className="w-4 h-4" /> },
    { kind: 'code', label: 'Prompt / code block (copy button)', icon: <Code2 className="w-4 h-4" /> },
    { kind: 'table', label: 'Insert table', icon: <Table2 className="w-4 h-4" /> },
    { kind: 'divider', label: 'Divider line', icon: <Minus className="w-4 h-4" /> }
  ];

  const updateFaq = (index: number, patch: Partial<BlogFaq>) => {
    if (!form) return;
    updateForm({ faq: form.faq.map((f, i) => (i === index ? { ...f, ...patch } : f)) });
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
        focusKeyword: form.focusKeyword.trim(),
        adsEnabled: form.adsEnabled,
        adCode: form.adCode.trim(),
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        read_time: `${Math.max(1, Math.round(words / 200))} min read`,
        faq: form.faq
          .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
          .filter((f) => f.question && f.answer),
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
            <div className="flex flex-wrap items-center gap-1 mb-2 p-1.5 rounded-xl border border-zinc-200 bg-zinc-50">
              {toolbarButtons.map((btn) => (
                <button
                  key={btn.kind}
                  type="button"
                  title={btn.label}
                  aria-label={btn.label}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => insertMarkdown(btn.kind)}
                  className="p-2 rounded-lg text-zinc-600 hover:bg-white hover:text-zinc-900 hover:shadow-sm transition cursor-pointer"
                >
                  {btn.icon}
                </button>
              ))}
              <button
                type="button"
                title="Insert Adsterra ad placement at cursor"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertMarkdown('ad')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 ml-1 rounded-lg bg-amber-100 text-amber-800 text-[11px] font-black hover:bg-amber-200 transition cursor-pointer"
              >
                <Megaphone className="w-3.5 h-3.5" />
                Insert Ad
              </button>
              <span className="ml-auto pr-2 text-[11px] font-semibold text-zinc-500">
                {seo?.words ?? 0} words · ~{Math.max(1, Math.round((seo?.words ?? 0) / 200))} min read
              </span>
            </div>
            <textarea
              ref={contentRef}
              value={form.content}
              onChange={(e) => updateForm({ content: e.target.value })}
              placeholder={'## Introduction\n\nWrite the post here. Use the toolbar above for headings, links, images, tables and prompt blocks.'}
              rows={16}
              className={`${inputClass} font-mono text-[13px] leading-relaxed`}
              required
            />
            <p className="text-[11px] text-zinc-400 mt-1">
              Select text first, then click a toolbar button to wrap it. Markdown supported: ##
              headings, **bold**, lists, links, images, tables, and ``` code fences (shown with a
              Copy button). Raw HTML is shown as text, never executed.
            </p>
            {showPreview && (
              <div className="mt-4 border border-zinc-200 rounded-2xl p-6 bg-[#fafafa] max-h-[480px] overflow-y-auto">
                <MarkdownContent
                  content={form.content || '_Nothing to preview yet._'}
                  renderAd={() => <BlogAdPlaceholder />}
                  appendAdIfNoMarker={form.adsEnabled && Boolean(form.adCode.trim())}
                />
              </div>
            )}
          </div>

          <div className="border border-amber-200 rounded-3xl p-5 bg-amber-50/50 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="text-sm font-extrabold text-zinc-900 inline-flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-amber-600" />
                Adsterra Ads
              </h4>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.adsEnabled}
                  onChange={(e) => updateForm({ adsEnabled: e.target.checked })}
                  className="w-4 h-4 accent-amber-600"
                />
                <span className="text-xs font-bold text-zinc-700">Enable ads on this post</span>
              </label>
            </div>

            <div>
              <label className={labelClass}>Adsterra Ad Code (banner / native banner)</label>
              <textarea
                value={form.adCode}
                onChange={(e) => updateForm({ adCode: e.target.value })}
                placeholder="Paste your Adsterra ad unit code here, e.g. the banner script with atOptions + invoke.js, or the native banner div + script."
                rows={5}
                className={`${inputClass} font-mono text-[12px] leading-relaxed`}
              />
              <p className="text-[11px] text-zinc-500 mt-1.5 leading-relaxed">
                Get the code from your Adsterra dashboard: <strong>Websites</strong> → your site →{' '}
                <strong>Get code</strong> for a banner or native banner ad unit, then paste the
                full snippet here. Use banner/native formats for in-article ads — popunder and
                social bar are site-wide formats and do not belong inside an article.{' '}
                <strong className="text-red-600">Never click your own ads</strong> — Adsterra
                bans accounts for self-clicks.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertMarkdown('ad')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-black shadow-sm transition cursor-pointer"
              >
                <Megaphone className="w-3.5 h-3.5" />
                Insert Ad in Content
              </button>
              <span className="text-[11px] font-semibold text-zinc-600">
                {countAdMarkers(form.content)} ad placement{countAdMarkers(form.content) === 1 ? '' : 's'} in content
                {' '}(<code className="font-mono">[[adsterra]]</code> markers)
              </span>
            </div>

            {form.adsEnabled && form.adCode.trim() && countAdMarkers(form.content) === 0 && (
              <p className="text-[11px] font-semibold text-amber-700 bg-amber-100/70 border border-amber-200 rounded-xl px-3 py-2">
                No ad marker in the content — the ad will appear automatically at the end of the
                article. Use “Insert Ad” to place it exactly where you want.
              </p>
            )}
            {countAdMarkers(form.content) > 0 && (!form.adsEnabled || !form.adCode.trim()) && (
              <p className="text-[11px] font-semibold text-amber-700 bg-amber-100/70 border border-amber-200 rounded-xl px-3 py-2">
                Ad markers are in the content, but ads are {form.adsEnabled ? 'missing the ad code' : 'turned off'} —
                nothing will show to readers until ads are enabled and the code is pasted above.
              </p>
            )}
            <p className="text-[11px] text-zinc-400">
              The same ad code is reused at every marker. Preview shows a placeholder box only —
              the real ad script never loads in the admin, so previewing creates no impressions.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className={`${labelClass} mb-0`}>FAQs (shown at the end of the article)</label>
              <button
                type="button"
                onClick={() => updateForm({ faq: [...form.faq, { question: '', answer: '' }] })}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563eb] hover:underline cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Add FAQ
              </button>
            </div>
            {form.faq.length === 0 ? (
              <p className="text-[11px] text-zinc-400">
                No FAQs yet. FAQs help SEO — add 3-5 common questions readers search for.
              </p>
            ) : (
              <div className="space-y-3">
                {form.faq.map((item, index) => (
                  <div key={index} className="border border-zinc-200 rounded-2xl p-4 bg-zinc-50/60 space-y-3">
                    <div className="flex items-start gap-2">
                      <input
                        value={item.question}
                        onChange={(e) => updateFaq(index, { question: e.target.value })}
                        placeholder={`Question ${index + 1}`}
                        className={inputClass}
                      />
                      <button
                        type="button"
                        onClick={() => updateForm({ faq: form.faq.filter((_, i) => i !== index) })}
                        className="p-2.5 rounded-xl border border-zinc-200 bg-white text-zinc-500 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition cursor-pointer shrink-0"
                        aria-label={`Remove FAQ ${index + 1}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <textarea
                      value={item.answer}
                      onChange={(e) => updateFaq(index, { answer: e.target.value })}
                      placeholder="Answer in 2-3 sentences"
                      rows={2}
                      className={inputClass}
                    />
                  </div>
                ))}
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
              <p className={`text-[11px] mt-1 font-semibold ${(() => { const len = (form.meta_title.trim() || form.title.trim()).length; return len >= 30 && len <= 60 ? 'text-emerald-600' : 'text-amber-600'; })()}`}>
                {(form.meta_title.trim() || form.title.trim()).length} / 30-60 characters
                {form.meta_title.trim() ? '' : ' (using post title)'}
              </p>
            </div>
            <div>
              <label className={labelClass}>Meta Description (SEO)</label>
              <input
                value={form.meta_description}
                onChange={(e) => updateForm({ meta_description: e.target.value })}
                placeholder="Defaults to the excerpt"
                className={inputClass}
              />
              <p className={`text-[11px] mt-1 font-semibold ${(() => { const len = (form.meta_description.trim() || form.excerpt.trim()).length; return len >= 120 && len <= 160 ? 'text-emerald-600' : 'text-amber-600'; })()}`}>
                {(form.meta_description.trim() || form.excerpt.trim()).length} / 120-160 characters
                {form.meta_description.trim() ? '' : ' (using excerpt)'}
              </p>
            </div>
          </div>

          {seo && (
            <div className="border border-zinc-200 rounded-3xl p-5 bg-zinc-50/60 space-y-5">
              <div className="flex flex-wrap items-center gap-4">
                <div
                  className={`w-16 h-16 rounded-full flex flex-col items-center justify-center border-4 shrink-0 ${
                    seo.score >= 80
                      ? 'border-emerald-500 text-emerald-600 bg-emerald-50'
                      : seo.score >= 50
                        ? 'border-amber-400 text-amber-600 bg-amber-50'
                        : 'border-red-400 text-red-500 bg-red-50'
                  }`}
                >
                  <span className="text-lg font-black leading-none">{seo.score}</span>
                  <span className="text-[9px] font-bold uppercase tracking-wider">SEO</span>
                </div>
                <div className="flex-1 min-w-[220px]">
                  <label className={labelClass}>Focus Keyword</label>
                  <input
                    value={form.focusKeyword}
                    onChange={(e) => updateForm({ focusKeyword: e.target.value })}
                    placeholder="e.g. funny talking animal ai video prompts"
                    className={inputClass}
                  />
                  <p className="text-[11px] text-zinc-400 mt-1">
                    The main search phrase this post should rank for. Score updates as you type.
                  </p>
                </div>
              </div>

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                {seo.checks.map((check) => (
                  <li key={check.label} className="flex items-start gap-2 text-xs">
                    {check.status === 'pass' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-px" />
                    ) : check.status === 'warn' ? (
                      <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-px" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-px" />
                    )}
                    <span>
                      <span className="font-bold text-zinc-800">{check.label}</span>
                      <span className="text-zinc-400"> — {check.hint}</span>
                    </span>
                  </li>
                ))}
              </ul>

              <div>
                <p className={`${labelClass} flex items-center gap-1.5`}>
                  <Search className="w-3.5 h-3.5" /> Google Search Preview
                </p>
                <div className="bg-white border border-zinc-200 rounded-2xl p-4 max-w-xl">
                  <p className="text-xs text-zinc-500 truncate">
                    viralprompts.shop <span className="text-zinc-400">› blog › {form.slug || slugify(form.title) || 'your-slug'}</span>
                  </p>
                  <p className="text-lg leading-snug text-[#1a0dab] font-medium mt-0.5 line-clamp-2">
                    {form.meta_title.trim() || form.title.trim() || 'Your blog post title'}
                  </p>
                  <p className="text-sm text-zinc-600 leading-snug mt-1 line-clamp-2">
                    {form.meta_description.trim() || form.excerpt.trim() || 'Your meta description will appear here. Write 120-160 characters that make people click.'}
                  </p>
                </div>
              </div>
            </div>
          )}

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
