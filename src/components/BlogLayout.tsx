import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, Crown, Sun, Moon, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { PaymentModal } from './PaymentModal';

interface BlogLayoutProps {
  children: (openSubscribe: () => void) => React.ReactNode;
}

/**
 * Standalone shell for /blog routes: brand header with real links back to
 * the homepage sections, theme toggle, VIP subscribe (same PaymentModal
 * flow as the homepage), and a footer with Blog / library links.
 */
export const BlogLayout: React.FC<BlogLayoutProps> = ({ children }) => {
  const { currentUser, isPremium } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const navigate = useNavigate();
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);

  const handleSubscribe = () => {
    if (!currentUser) {
      navigate('/login');
      return;
    }
    setPaymentModalOpen(true);
  };

  return (
    <div
      className={`min-h-screen flex flex-col font-['Plus_Jakarta_Sans'] selection:bg-[#2563eb] selection:text-white ${
        isDark ? 'bg-[#0b0f19] text-white' : 'bg-[#fafafa] text-zinc-900'
      }`}
    >
      <header className="w-full bg-white text-zinc-900 border-b border-zinc-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <nav className="flex items-center justify-between gap-4 py-4">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-[#2563eb] flex items-center justify-center shadow-md shadow-blue-600/20 group-hover:scale-105 transition-transform">
                <Sparkles className="w-5 h-5 text-white fill-white/20" />
              </div>
              <div>
                <span className="font-extrabold text-lg sm:text-xl tracking-tight text-zinc-900">
                  AI Prompt <span className="text-[#2563eb]">Hub</span>
                </span>
                <p className="text-[11px] hidden sm:block -mt-0.5 text-zinc-500">
                  Viral AI Video Directory &amp; Academy
                </p>
              </div>
            </Link>

            <div className="flex items-center gap-1 sm:gap-2 text-sm font-semibold">
              <Link
                to="/"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-zinc-900 hover:text-[#2563eb] hover:bg-zinc-100 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                All Prompts
              </Link>
              <Link
                to="/blog"
                className="px-3 py-1.5 rounded-xl bg-[#2563eb] text-white font-bold shadow-sm"
              >
                Blog
              </Link>
              <button
                onClick={toggleTheme}
                title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                className="p-2 rounded-xl border bg-zinc-100 border-zinc-200 text-zinc-900 hover:bg-zinc-200 transition cursor-pointer"
                aria-label="Toggle theme"
              >
                {isDark ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                onClick={handleSubscribe}
                className="flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold text-white bg-[#2563eb] hover:bg-blue-700 active:scale-95 transition-all shadow-md shadow-blue-600/20 rounded-xl cursor-pointer"
              >
                <Crown className="w-4 h-4" />
                <span>{isPremium ? 'VIP Active' : 'Go VIP'}</span>
              </button>
            </div>
          </nav>
        </div>
      </header>

      <main className="flex-1 w-full">{children(handleSubscribe)}</main>

      <footer className="w-full bg-zinc-950 text-zinc-300 border-t border-zinc-800 py-10 px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p className="text-zinc-400">
            © 2026 AI Prompt Hub. Viral AI video prompts, master guides, and creator resources.
          </p>
          <div className="flex items-center gap-5 font-semibold">
            <Link to="/" className="hover:text-white transition">All Prompts</Link>
            <Link to="/blog" className="hover:text-white transition">Blog</Link>
            <button onClick={handleSubscribe} className="hover:text-white transition cursor-pointer">
              VIP Membership
            </button>
          </div>
        </div>
      </footer>

      <PaymentModal isOpen={paymentModalOpen} onClose={() => setPaymentModalOpen(false)} />
    </div>
  );
};
