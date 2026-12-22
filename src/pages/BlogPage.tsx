import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Search, Clock, Calendar, Crown, RefreshCw, AlertCircle } from 'lucide-react';
import { BlogLayout } from '../components/BlogLayout';
import { BlogPost } from '../types';
import { fetchPublishedBlogPosts } from '../services/blogService';
import { BLOG_CATEGORIES } from '../data/blogSeedData';
import { useTheme } from '../context/ThemeContext';

const formatDate = (iso: string): string => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

export const BlogPage: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');

  useEffect(() => {
    document.title = 'Blog — AI Video Prompt Guides & Collections | AI Prompt Hub';
    const meta = document.querySelector('meta[name="description"]');
    const previous = meta?.getAttribute('content') || '';
    meta?.setAttribute(
      'content',
      'Copy-paste AI video prompt collections, Veo and Google Flow guides, cinematic techniques, and TikTok growth tips from AI Prompt Hub.'
    );
    return () => {
      if (previous) meta?.setAttribute('content', previous);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchPublishedBlogPosts()
      .then((fetched) => {
        if (!cancelled) setPosts(fetched);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const categories = useMemo(() => {
    const present = new Set(posts.map((p) => p.category));
    return ['All Categories', ...BLOG_CATEGORIES.filter((c) => present.has(c))];
  }, [posts]);

  const filtered = useMemo(() => {
    let result = posts;
    if (selectedCategory !== 'All Categories') {
      result = result.filter((p) => p.category === selectedCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.excerpt.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.tags?.some((t) => t.toLowerCase().includes(q))
      );
    }
    return result;
  }, [posts, selectedCategory, searchQuery]);

  return (
    <BlogLayout>
      {() => (
        <section className="max-w-6xl mx-auto px-4 py-10 sm:py-14">
          <div className="text-center mb-10">
            <div
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider mb-3 border ${
                isDark
                  ? 'bg-blue-500/10 border-blue-500/20 text-blue-400'
                  : 'bg-blue-50 border-blue-200 text-[#2563eb]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              AI Prompt Hub Blog
            </div>
            <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight">
              Prompt Guides &amp; <span className="text-[#2563eb]">Collections</span>
            </h1>
            <p className={`text-sm sm:text-base mt-2 max-w-2xl mx-auto ${isDark ? 'text-zinc-400' : 'text-zinc-600'}`}>
              Copy-paste AI video prompt collections, Veo and Google Flow guides, and the
              techniques behind viral TikTok, Reels, and Shorts.
            </p>
          </div>

          {/* Search + category filter */}
          <div className="flex flex-col gap-4 mb-8">
            <div className="relative max-w-xl mx-auto w-full">
              <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search blog posts..."
                className={`w-full rounded-2xl border py-3 pl-11 pr-4 text-sm focus:outline-none focus:border-[#2563eb] transition ${
                  isDark
                    ? 'bg-[#141622] border-white/10 text-white placeholder:text-zinc-500'
                    : 'bg-white border-zinc-200 text-zinc-900 placeholder:text-zinc-400 shadow-sm'
                }`}
              />
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-[#2563eb] text-white shadow-sm'
                      : isDark
                        ? 'bg-white/5 text-zinc-300 hover:bg-white/10 border border-white/10'
                        : 'bg-white text-zinc-700 hover:bg-zinc-100 border border-zinc-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="py-20 text-center flex flex-col items-center gap-3">
              <RefreshCw className="w-8 h-8 text-[#2563eb] animate-spin" />
              <p className={`text-sm font-semibold ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
                Loading blog posts...
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div
              className={`py-16 text-center rounded-3xl border p-8 max-w-lg mx-auto ${
                isDark ? 'bg-[#141622] border-white/10' : 'bg-white border-zinc-200 shadow-sm'
              }`}
            >
              <AlertCircle className="w-12 h-12 text-zinc-400 mx-auto mb-3" />
              <h2 className="text-lg font-bold">No Posts Found</h2>
              <p className={`text-xs mt-1 ${isDark ? 'text-zinc-400' : 'text-zinc-600'}`}>
                Try a different search term or category.
              </p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All Categories');
                }}
                className="mt-4 px-4 py-2 bg-[#2563eb] text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((post) => (
                <Link
                  key={post.id}
                  to={`/blog/${post.slug}`}
                  className={`group rounded-3xl border overflow-hidden flex flex-col transition hover:-translate-y-0.5 hover:shadow-xl ${
                    isDark ? 'bg-[#141622] border-white/10' : 'bg-white border-zinc-200 shadow-sm'
                  }`}
                >
                  <div className="relative aspect-[16/9] overflow-hidden bg-zinc-200 dark:bg-zinc-800">
                    {post.cover_image && (
                      <img
                        src={post.cover_image}
                        alt={post.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    )}
                    <span
                      className={`absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                        post.is_premium
                          ? 'bg-amber-400 text-zinc-950'
                          : 'bg-emerald-500 text-white'
                      }`}
                    >
                      {post.is_premium ? (
                        <>
                          <Crown className="w-3 h-3" /> VIP
                        </>
                      ) : (
                        'Free'
                      )}
                    </span>
                  </div>
                  <div className="p-5 flex flex-col flex-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563eb]">
                      {post.category}
                    </span>
                    <h2 className="text-base font-extrabold leading-snug mt-1.5 group-hover:text-[#2563eb] transition-colors">
                      {post.title}
                    </h2>
                    <p
                      className={`text-xs leading-relaxed mt-2 flex-1 line-clamp-3 ${
                        isDark ? 'text-zinc-400' : 'text-zinc-600'
                      }`}
                    >
                      {post.excerpt}
                    </p>
                    <div
                      className={`flex items-center gap-4 mt-4 pt-4 border-t text-[11px] font-medium ${
                        isDark ? 'border-white/10 text-zinc-500' : 'border-zinc-100 text-zinc-500'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatDate(post.published_at)}
                      </span>
                      {post.read_time && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {post.read_time}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}
    </BlogLayout>
  );
};
