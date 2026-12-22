import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Crown,
  Lock,
  MessageCircle,
  RefreshCw,
  User as UserIcon
} from 'lucide-react';
import { BlogLayout } from '../components/BlogLayout';
import { MarkdownContent, ADSTERRA_MARKER } from '../components/MarkdownContent';
import { BlogAdSlot } from '../components/BlogAdSlot';
import { BlogPost } from '../types';
import { fetchBlogPostBySlug, fetchPublishedBlogPosts } from '../services/blogService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const WHATSAPP_CHANNEL_URL = 'https://whatsapp.com/channel/0029Va7MRrl7YScwkslIqS0F';
const SITE_ORIGIN = 'https://www.viralprompts.shop';

const formatDate = (iso: string): string => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
};

const upsertMeta = (selector: string, attr: string, value: string): (() => void) => {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  const created = !el;
  if (!el) {
    el = document.createElement('meta');
    const nameMatch = selector.match(/\[name="([^"]+)"\]/);
    const propMatch = selector.match(/\[property="([^"]+)"\]/);
    if (nameMatch) el.setAttribute('name', nameMatch[1]);
    if (propMatch) el.setAttribute('property', propMatch[1]);
    document.head.appendChild(el);
  }
  const previous = el.getAttribute(attr);
  el.setAttribute(attr, value);
  return () => {
    if (created) el?.remove();
    else if (previous !== null) el?.setAttribute(attr, previous);
  };
};

export const BlogPostPage: React.FC = () => {
  const { slug = '' } = useParams();
  const { isPremium } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [post, setPost] = useState<BlogPost | null>(null);
  const [related, setRelated] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    Promise.all([fetchBlogPostBySlug(slug), fetchPublishedBlogPosts()])
      .then(([fetched, all]) => {
        if (cancelled) return;
        if (!fetched) {
          setNotFound(true);
          setPost(null);
          return;
        }
        setPost(fetched);
        const sameCategory = all.filter((p) => p.slug !== fetched.slug && p.category === fetched.category);
        const others = all.filter((p) => p.slug !== fetched.slug && p.category !== fetched.category);
        setRelated([...sameCategory, ...others].slice(0, 3));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    window.scrollTo({ top: 0 });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  // Per-post SEO: title, description, canonical, Open Graph, Article/FAQ JSON-LD.
  // Note: this is a client-rendered SPA, so crawlers that do not run JS will
  // only see index.html defaults. Prerendering blog pages is the next step
  // for full indexing (see BLOG-SETUP.md).
  useEffect(() => {
    if (!post) return;
    const url = `${SITE_ORIGIN}/blog/${post.slug}`;
    const title = post.meta_title || post.title;
    const description = post.meta_description || post.excerpt;
    const previousTitle = document.title;
    document.title = `${title} | AI Prompt Hub`;

    const cleanups = [
      upsertMeta('meta[name="description"]', 'content', description),
      upsertMeta('meta[property="og:title"]', 'content', title),
      upsertMeta('meta[property="og:description"]', 'content', description),
      upsertMeta('meta[property="og:type"]', 'content', 'article'),
      upsertMeta('meta[property="og:url"]', 'content', url),
      ...(post.cover_image
        ? [upsertMeta('meta[property="og:image"]', 'content', post.cover_image)]
        : [])
    ];

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    const canonicalCreated = !canonical;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    const previousCanonical = canonical.getAttribute('href');
    canonical.setAttribute('href', url);

    const schema: Record<string, unknown>[] = [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: post.title,
        description,
        image: post.cover_image ? [post.cover_image] : undefined,
        author: { '@type': 'Organization', name: post.author || 'AI Prompt Hub Team' },
        publisher: { '@type': 'Organization', name: 'AI Prompt Hub' },
        datePublished: post.published_at,
        dateModified: post.updated_at || post.published_at,
        mainEntityOfPage: url
      }
    ];
    if (post.faq && post.faq.length > 0) {
      schema.push({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: post.faq.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: f.answer }
        }))
      });
    }
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'blog-post-jsonld';
    script.textContent = JSON.stringify(schema.length === 1 ? schema[0] : schema);
    document.head.appendChild(script);

    return () => {
      document.title = previousTitle;
      cleanups.forEach((fn) => fn());
      if (canonicalCreated) canonical?.remove();
      else if (previousCanonical !== null) canonical?.setAttribute('href', previousCanonical);
      script.remove();
    };
  }, [post]);

  const isLocked = Boolean(post?.is_premium && !isPremium);

  // Teaser for locked VIP posts: excerpt + first two paragraphs only,
  // matching the Master Prompts VIP gate (blurred preview + unlock CTA).
  const teaserContent = useMemo(() => {
    if (!post) return '';
    const paragraphs = post.content
      .split(/\n\s*\n/)
      .filter((p) => p.trim() && !p.trim().startsWith('#') && p.trim() !== ADSTERRA_MARKER);
    return paragraphs.slice(0, 2).join('\n\n');
  }, [post]);

  return (
    <BlogLayout>
      {(openSubscribe) => (
        <article className="max-w-3xl mx-auto px-4 py-10 sm:py-14">
          <Link
            to="/blog"
            className={`inline-flex items-center gap-1.5 text-xs font-bold mb-6 hover:text-[#2563eb] transition ${
              isDark ? 'text-zinc-400' : 'text-zinc-500'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Blog
          </Link>

          {loading ? (
            <div className="py-20 text-center flex flex-col items-center gap-3">
              <RefreshCw className="w-8 h-8 text-[#2563eb] animate-spin" />
              <p className={`text-sm font-semibold ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
                Loading article...
              </p>
            </div>
          ) : notFound || !post ? (
            <div className="py-16 text-center">
              <h1 className="text-2xl font-black">Article Not Found</h1>
              <p className={`text-sm mt-2 ${isDark ? 'text-zinc-400' : 'text-zinc-600'}`}>
                This blog post does not exist or has been unpublished.
              </p>
              <Link
                to="/blog"
                className="inline-block mt-5 px-5 py-2.5 bg-[#2563eb] text-white rounded-xl text-sm font-bold hover:bg-blue-700 transition"
              >
                Browse All Posts
              </Link>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <span className="px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#2563eb] text-[11px] font-black uppercase tracking-wider">
                  {post.category}
                </span>
                {post.is_premium && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-400 text-zinc-950 text-[11px] font-black uppercase tracking-wider">
                    <Crown className="w-3 h-3" /> VIP
                  </span>
                )}
              </div>

              <h1 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight">
                {post.title}
              </h1>
              <p className={`text-base sm:text-lg leading-relaxed mt-4 ${isDark ? 'text-zinc-400' : 'text-zinc-600'}`}>
                {post.excerpt}
              </p>

              <div
                className={`flex flex-wrap items-center gap-5 mt-6 pb-6 border-b text-xs font-medium ${
                  isDark ? 'border-white/10 text-zinc-400' : 'border-zinc-200 text-zinc-500'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <UserIcon className="w-3.5 h-3.5" />
                  {post.author || 'AI Prompt Hub Team'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatDate(post.published_at)}
                </span>
                {post.read_time && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    {post.read_time}
                  </span>
                )}
              </div>

              {post.cover_image && (
                <img
                  src={post.cover_image}
                  alt={post.title}
                  className="w-full aspect-[16/9] object-cover rounded-3xl mt-8 border border-zinc-200 dark:border-white/10"
                />
              )}

              {isLocked ? (
                <>
                  <div className="relative mt-2">
                    <div className="blur-md select-none opacity-50 pointer-events-none" aria-hidden="true">
                      <MarkdownContent content={teaserContent} isDark={isDark} />
                    </div>
                  </div>
                  <div
                    className={`mt-6 rounded-3xl border p-8 text-center ${
                      isDark ? 'bg-[#141622] border-white/10' : 'bg-white border-zinc-200 shadow-sm'
                    }`}
                  >
                    <Lock className="w-10 h-10 text-[#2563eb] mx-auto mb-3" />
                    <h2 className="text-xl font-black">This Is a VIP Article</h2>
                    <p className={`text-sm mt-2 max-w-md mx-auto ${isDark ? 'text-zinc-400' : 'text-zinc-600'}`}>
                      Unlock the full guide, universal templates, and every Premium prompt in the
                      library with VIP membership.
                    </p>
                    <button
                      onClick={openSubscribe}
                      className="mt-5 inline-flex items-center gap-2 px-6 py-3 bg-[#2563eb] hover:bg-blue-700 text-white rounded-xl text-sm font-bold shadow-md shadow-blue-600/25 transition cursor-pointer"
                    >
                      <Crown className="w-4 h-4" />
                      Unlock With VIP
                    </button>
                  </div>
                </>
              ) : (
                <MarkdownContent
                  content={post.content}
                  isDark={isDark}
                  renderAd={
                    post.adsEnabled && post.adCode?.trim()
                      ? () => <BlogAdSlot code={post.adCode as string} isDark={isDark} />
                      : undefined
                  }
                  appendAdIfNoMarker={Boolean(post.adsEnabled && post.adCode?.trim())}
                />
              )}

              {!isLocked && post.faq && post.faq.length > 0 && (
                <section className="mt-12">
                  <h2 className="text-2xl font-extrabold tracking-tight mb-4">
                    Frequently Asked Questions
                  </h2>
                  <div className="space-y-3">
                    {post.faq.map((item, idx) => (
                      <details
                        key={idx}
                        className={`rounded-2xl border p-5 ${
                          isDark ? 'bg-[#141622] border-white/10' : 'bg-white border-zinc-200'
                        }`}
                      >
                        <summary className="font-bold cursor-pointer">{item.question}</summary>
                        <p className={`text-sm leading-relaxed mt-2 ${isDark ? 'text-zinc-400' : 'text-zinc-600'}`}>
                          {item.answer}
                        </p>
                      </details>
                    ))}
                  </div>
                </section>
              )}

              {/* Conversion CTA */}
              <section className="mt-12 rounded-3xl bg-[#2563eb] text-white p-8 text-center shadow-lg shadow-blue-600/25">
                <h2 className="text-2xl font-black tracking-tight">Get New Viral Prompts Daily</h2>
                <p className="text-sm text-blue-100 mt-2 max-w-md mx-auto">
                  Join our WhatsApp channel for fresh prompts every day, or unlock unlimited
                  Premium prompts, negative prompts, and master guides with VIP.
                </p>
                <div className="flex flex-col sm:flex-row justify-center gap-3 mt-6">
                  <a
                    href={WHATSAPP_CHANNEL_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white text-[#2563eb] rounded-xl text-sm font-bold hover:bg-blue-50 transition"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Join WhatsApp Channel
                  </a>
                  {!isPremium && (
                    <button
                      onClick={openSubscribe}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-zinc-950 text-white rounded-xl text-sm font-bold hover:bg-zinc-800 transition cursor-pointer"
                    >
                      <Crown className="w-4 h-4 text-amber-400" />
                      Unlock Unlimited Prompts
                    </button>
                  )}
                </div>
              </section>

              {related.length > 0 && (
                <section className="mt-14">
                  <h2 className="text-2xl font-extrabold tracking-tight mb-5">Related Posts</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    {related.map((rel) => (
                      <Link
                        key={rel.id}
                        to={`/blog/${rel.slug}`}
                        className={`group rounded-3xl border overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg ${
                          isDark ? 'bg-[#141622] border-white/10' : 'bg-white border-zinc-200 shadow-sm'
                        }`}
                      >
                        {rel.cover_image && (
                          <img
                            src={rel.cover_image}
                            alt={rel.title}
                            loading="lazy"
                            className="w-full aspect-[16/9] object-cover"
                          />
                        )}
                        <div className="p-4">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#2563eb]">
                            {rel.category}
                          </span>
                          <h3 className="text-sm font-extrabold leading-snug mt-1 group-hover:text-[#2563eb] transition-colors">
                            {rel.title}
                          </h3>
                          <p className={`text-[11px] mt-2 ${isDark ? 'text-zinc-500' : 'text-zinc-500'}`}>
                            {formatDate(rel.published_at)}
                            {rel.read_time ? ` · ${rel.read_time}` : ''}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </article>
      )}
    </BlogLayout>
  );
};
