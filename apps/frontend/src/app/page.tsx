'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { AppHeader } from '@/components/AppHeader';
import { AppFooter } from '@/components/AppFooter';
import { MarkdownRenderer } from '@/components/MarkdownRenderer';
import { useScrollReveal } from '@/lib/useScrollReveal';
import { postsApi, Post } from '@/lib/api';
import { LeaderboardWidget } from '@/components/LeaderboardWidget';
import { CreditBadge } from '@/lib/badges';
import {
  BookOpen,
  MessageSquare,
  Sigma,
  Eye,
  Clock,
  ArrowRight,
  Sparkles,
  Users,
  FileText,
  ChevronRight,
  Tag,
  Trophy,
} from 'lucide-react';

// ─── Math Showcase formulas ───────────────────────────────────────────────────
const MATH_EXAMPLES = [
  {
    label: 'Tích phân Euler',
    formula: '$$\\int_0^\\infty e^{-x^2}\\,dx = \\dfrac{\\sqrt{\\pi}}{2}$$',
  },
  {
    label: 'Định lý Euler',
    formula: '$$e^{i\\pi} + 1 = 0$$',
  },
  {
    label: 'Phương trình Schrödinger',
    formula: '$$i\\hbar\\dfrac{\\partial}{\\partial t}\\Psi = \\hat{H}\\Psi$$',
  },
  {
    label: 'Chuỗi Taylor',
    formula: '$$f(x) = \\sum_{n=0}^{\\infty} \\dfrac{f^{(n)}(a)}{n!}(x-a)^n$$',
  },
  {
    label: 'Định lý Bayes',
    formula: '$$P(A|B) = \\dfrac{P(B|A)\\,P(A)}{P(B)}$$',
  },
  {
    label: 'Biến đổi Fourier',
    formula: '$$\\hat{f}(\\xi) = \\int_{-\\infty}^{\\infty} f(x)\\,e^{-2\\pi i x\\xi}\\,dx$$',
  },
];

// ─── Floating math symbols (reuse from auth panel style) ──────────────────────
const FLOATING_SYMBOLS = ['∑', 'π', '∫', '√', '∂', 'Δ', 'φ', 'θ', '∞', 'λ'];

// ─── Feature cards ────────────────────────────────────────────────────────────
const FEATURES = [
  {
    icon: <MessageSquare size={28} />,
    title: 'Diễn đàn Hỏi-Đáp',
    description:
      'Đặt câu hỏi toán học và nhận giải đáp từ cộng đồng. Công thức LaTeX render trực tiếp trong câu hỏi và câu trả lời.',
    color: 'from-sky-500/20 to-sky-400/10',
    border: 'border-sky-400/30',
    iconColor: 'text-sky-400',
    badge: 'coming soon',
    badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-400/30',
    href: '#',
  },
  {
    icon: <BookOpen size={28} />,
    title: 'Blog Toán học',
    description:
      'Chia sẻ bài viết chuyên sâu về toán học và nghệ thuật. Editor Markdown hỗ trợ LaTeX và ảnh.',
    color: 'from-[#E8B84B]/20 to-amber-400/10',
    border: 'border-[#E8B84B]/30',
    iconColor: 'text-[#E8B84B]',
    badge: 'Active',
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30',
    href: '/blog',
  },
  {
    icon: <Sigma size={28} />,
    title: 'LaTeX Rendering',
    description:
      'Viết công thức toán với cú pháp LaTeX chuẩn, render real-time bằng KaTeX. Hỗ trợ inline $...$ và display $$...$$.',
    color: 'from-purple-500/20 to-purple-400/10',
    border: 'border-purple-400/30',
    iconColor: 'text-purple-400',
    badge: 'Powered by KaTeX',
    badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-400/30',
    href: '/editor',
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatDate(dateStr: string) {
  const date = new Date(dateStr);
  return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function truncateText(text: string, maxLength: number) {
  // Strip markdown/LaTeX for preview
  const stripped = text
    .replace(/\$\$[\s\S]*?\$\$/g, '[công thức]')
    .replace(/\$[^$]*\$/g, '[công thức]')
    .replace(/#{1,6}\s/g, '')
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`[^`]+`/g, '')
    .trim();
  if (stripped.length <= maxLength) return stripped;
  return stripped.slice(0, maxLength) + '…';
}

// ─── Post Card Skeleton ───────────────────────────────────────────────────────
function PostCardSkeleton() {
  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden animate-pulse">
      <div className="h-44 bg-white/10" />
      <div className="p-5 flex flex-col gap-3">
        <div className="h-3 bg-white/10 rounded w-1/3" />
        <div className="h-5 bg-white/15 rounded w-4/5" />
        <div className="h-3 bg-white/10 rounded w-full" />
        <div className="h-3 bg-white/10 rounded w-3/4" />
        <div className="flex items-center gap-2 mt-2">
          <div className="w-6 h-6 rounded-full bg-white/10" />
          <div className="h-3 bg-white/10 rounded w-20" />
        </div>
      </div>
    </div>
  );
}

// ─── Post Card ────────────────────────────────────────────────────────────────
function PostCard({ post }: { post: Post }) {
  return (
    <Link
      href={`/blog/${post.slug}`}
      className="group bg-white/5 hover:bg-white/8 border border-white/10 hover:border-[#E8B84B]/40 rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-[0_0_30px_rgba(232,184,75,0.12)] hover:-translate-y-1 flex flex-col"
    >
      {/* Cover image or gradient placeholder */}
      <div className="relative h-44 overflow-hidden bg-gradient-to-br from-[#1E2A45] to-[#2B3D5E] shrink-0">
        {post.coverImageUrl ? (
          <img
            src={post.coverImageUrl}
            alt={post.title}
            className="w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center opacity-20">
            <Sigma size={64} className="text-[#E8B84B]" />
          </div>
        )}
        {/* Tags overlay */}
        {post.tags.length > 0 && (
          <div className="absolute bottom-3 left-3 flex gap-1.5 flex-wrap">
            {post.tags.slice(0, 2).map((tag) => (
              <span
                key={tag.id}
                className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-black/50 backdrop-blur-sm text-[#E8B84B] border border-[#E8B84B]/30"
              >
                #{tag.name}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-5 flex flex-col gap-2 flex-1">
        {/* Meta */}
        <div className="flex items-center gap-3 text-white/40 text-xs">
          <span className="flex items-center gap-1">
            <Clock size={11} />
            {formatDate(post.createdAt)}
          </span>
          <span className="flex items-center gap-1">
            <Eye size={11} />
            {post.viewCount.toLocaleString('vi-VN')} lượt xem
          </span>
          {post._count && (
            <span className="flex items-center gap-1">
              <MessageSquare size={11} />
              {post._count.comments}
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className="text-base font-bold text-white group-hover:text-[#E8B84B] transition-colors leading-snug line-clamp-2">
          {post.title}
        </h3>

        {/* Excerpt */}
        <p className="text-sm text-white/55 leading-relaxed line-clamp-2 flex-1">
          {truncateText(post.content, 120)}
        </p>

        {/* Author */}
        <div className="flex items-center gap-2 mt-1 pt-3 border-t border-white/8">
          <div className="w-6 h-6 rounded-full bg-[#E8B84B]/20 border border-[#E8B84B]/30 text-[#E8B84B] flex items-center justify-center font-bold text-[10px] overflow-hidden shrink-0">
            {post.author.avatarUrl ? (
              <img src={post.author.avatarUrl} alt={post.author.username} className="w-full h-full object-cover" />
            ) : (
              post.author.username.substring(0, 2).toUpperCase()
            )}
          </div>
          <span className="text-xs text-white/70 font-medium truncate">{post.author.displayName || post.author.username}</span>
          <CreditBadge creditPoints={post.author.creditPoints || 0} size="xs" />
          <ChevronRight
            size={12}
            className="ml-auto text-white/20 group-hover:text-[#E8B84B] group-hover:translate-x-1 transition-all shrink-0"
          />
        </div>
      </div>
    </Link>
  );
}

// ─── Main home content ────────────────────────────────────────────────────────
function HomeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loginWithTokens } = useAuth();

  // Activate scroll-triggered entrance transitions on all elements with .scroll-reveal
  useScrollReveal(0.12);

  const [latestPosts, setLatestPosts] = useState<Post[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [activeMath, setActiveMath] = useState(0);
  const [statsVisible, setStatsVisible] = useState(false);

  // Google OAuth callback: read tokens from URL query params
  useEffect(() => {
    const oauthToken = searchParams.get('token');
    const oauthRefreshToken = searchParams.get('refreshToken');

    if (oauthToken && oauthRefreshToken) {
      loginWithTokens(oauthToken, oauthRefreshToken)
        .catch(() => { })
        .finally(() => {
          router.replace('/');
        });
    }
  }, [searchParams, loginWithTokens, router]);

  // Fetch latest posts
  useEffect(() => {
    postsApi
      .list({ limit: 3, sortBy: 'date' })
      .then((res) => setLatestPosts(res.posts))
      .catch(() => setLatestPosts([]))
      .finally(() => setLoadingPosts(false));
  }, []);

  // Rotate math examples
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveMath((prev) => (prev + 1) % MATH_EXAMPLES.length);
    }, 3800);
    return () => clearInterval(interval);
  }, []);

  // Trigger stats counter animation on scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStatsVisible(true);
        } else {
          setStatsVisible(false);
        }
      },
      { threshold: 0.3 },
    );
    const el = document.getElementById('stats-section');
    if (el) observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen flex flex-col page-fade-in" style={{ background: 'var(--surface)' }}>
      <AppHeader pageName="Trang chủ" />

      {/* ══════════════════════════════════════════════════
          HERO SECTION
      ══════════════════════════════════════════════════ */}
      <section className="relative min-h-[calc(100vh-64px)] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#0E1520] via-[#141D30] to-[#1E2A45]">
        {/* Radial glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 70% 50% at 50% 40%, rgba(232,184,75,0.07) 0%, transparent 60%), radial-gradient(ellipse 40% 30% at 20% 70%, rgba(56,189,248,0.05) 0%, transparent 50%)',
          }}
        />

        {/* Grid overlay */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.03]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)',
            backgroundSize: '60px 60px',
          }}
        />

        {/* Floating math symbols */}
        {FLOATING_SYMBOLS.map((sym, i) => (
          <span
            key={i}
            className="floating-symbol select-none"
            style={{
              top: `${10 + ((i * 17) % 75)}%`,
              left: `${5 + ((i * 23) % 85)}%`,
              animationDelay: `${-i * 2.2}s`,
              fontSize: `${2 + (i % 3)}rem`,
            }}
          >
            {sym}
          </span>
        ))}

        {/* Hero content */}
        <div className="relative z-10 max-w-4xl mx-auto px-6 text-center flex flex-col items-center gap-8 py-12">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#E8B84B]/30 bg-[#E8B84B]/10 text-[#E8B84B] text-xs font-semibold tracking-wider uppercase">
            <Sparkles size={12} />
            Chào mừng đến với LensMath!
          </div>

          {/* Headline */}
          <h1
            className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight"
            style={{ fontFamily: 'var(--font-lora), Lora, Georgia, serif' }}
          >
            Giao điểm của{' '}
            <span
              className="relative inline-block"
              style={{
                color: '#E8B84B',
                textShadow: '0 0 40px rgba(232,184,75,0.4)',
              }}
            >
              Toán học
            </span>{' '}
            &amp;{' '}
            <span
              className="relative inline-block"
              style={{ color: '#7DD3FC', textShadow: '0 0 40px rgba(125,211,252,0.3)' }}
            >
              Nghệ thuật
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-base sm:text-lg text-white/60 max-w-2xl leading-relaxed">
            Không gian thảo luận trực tuyến dành cho những người yêu thích toán học. Nơi mọi người cùng trao đổi, chia sẻ bài viết, giải toán và chiêm ngưỡng vẻ đẹp ẩn giấu đằng sau những con số. Hệ thống hỗ trợ gõ công thức chuẩn {' '}
            <span className="text-[#E8B84B] font-semibold">KaTeX</span>, giúp việc trình bày lời giải mượt mà nhất.
          </p>

          {/* Inline math preview with fixed height, smooth transition & proper vertical padding to prevent formula clipping */}
          <div className="w-full max-w-lg mx-auto hero-math-card rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-md px-6 py-4 overflow-visible min-h-[155px] sm:min-h-[165px] flex flex-col justify-center items-center shadow-xl transition-all duration-300">
            <p className="text-[11px] uppercase tracking-widest text-[#E8B84B] mb-2 font-mono font-bold">
              {MATH_EXAMPLES[activeMath].label}
            </p>
            <div
              key={activeMath}
              className="math-formula-anim w-full text-white [&_.katex]:!text-white [&_.katex-html]:!text-white [&_.katex-display]:my-1.5 [&_.katex-display]:py-1 overflow-x-auto flex justify-center items-center"
            >
              <MarkdownRenderer
                content={MATH_EXAMPLES[activeMath].formula}
                className="!prose-invert text-center w-full"
              />
            </div>
          </div>

          {/* CTA buttons */}
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <Link
              href="/blog"
              className="group flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm bg-[#E8B84B] hover:bg-[#F0CC70] text-[#1A1E2C] shadow-[0_0_24px_rgba(232,184,75,0.3)] hover:shadow-[0_0_36px_rgba(232,184,75,0.45)] transition-all duration-200 hover:-translate-y-0.5"
            >
              <BookOpen size={16} />
              Khám phá bài viết
              <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
            </Link>
            <Link
              href="#features"
              className="flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm border border-white/20 text-white/80 hover:text-white hover:bg-white/8 hover:border-white/30 transition-all duration-200"
            >
              Tìm hiểu thêm
            </Link>
          </div>

          {/* Auth status */}
          {user ? (
            <div className="flex items-center gap-2 text-xs text-emerald-300/80 bg-emerald-500/10 border border-emerald-500/20 px-4 py-2 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Xin chào,{' '}
              <strong className="font-semibold">{user.username}</strong>! Bạn đang đăng nhập với quyền{' '}
              <span className="font-mono text-emerald-400">{user.role}</span>
            </div>
          ) : (
            <div className="flex items-center gap-3 text-xs text-white/40">
              <span>Chưa có tài khoản?</span>
              <Link
                href="/auth/register"
                className="text-[#E8B84B] font-semibold hover:text-[#F0CC70] underline underline-offset-2 transition-colors"
              >
                Đăng ký miễn phí →
              </Link>
            </div>
          )}
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 text-white/20 animate-bounce">
          <div className="w-5 h-8 rounded-full border border-white/20 flex items-start justify-center p-1">
            <div className="w-1 h-2 rounded-full bg-white/40 animate-[scrollDot_1.5s_ease-in-out_infinite]" />
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════
          STATS BAR
      ══════════════════════════════════════════════════ */}
      {/* <section
        id="stats-section"
        className="relative py-10 bg-gradient-to-r from-[#C99A2E] via-[#E8B84B] to-[#F0CC70] overflow-hidden"
      >
        <div className="absolute inset-0 pointer-events-none" style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }} />
        <div className="relative z-10 max-w-4xl mx-auto px-6 grid grid-cols-3 gap-6">
          {[
            { icon: <FileText size={22} />, value: '100+', label: 'Bài viết' },
            { icon: <Users size={22} />, value: '500+', label: 'Thành viên' },
            { icon: <MessageSquare size={22} />, value: '1,000+', label: 'Thảo luận' },
          ].map((stat, i) => (
            <div
              key={i}
              className={`flex flex-col items-center gap-1 transition-all duration-700 ${statsVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                }`}
              style={{ transitionDelay: `${i * 120}ms` }}
            >
              <span className="text-[#1A1E2C]/60">{stat.icon}</span>
              <span className="text-3xl sm:text-4xl font-extrabold text-[#1A1E2C] tracking-tight stat-number">
                {stat.value}
              </span>
              <span className="text-xs sm:text-sm font-semibold text-[#1A1E2C]/70 uppercase tracking-widest">
                {stat.label}
              </span>
            </div>
          ))}
        </div>
      </section> */}

      {/* ══════════════════════════════════════════════════
          FEATURES SECTION
      ══════════════════════════════════════════════════ */}
      <section
        id="features"
        className="py-20 px-6 bg-gradient-to-b from-[#1E2A45] to-[#141D30] relative overflow-hidden"
      >
        <div className="absolute inset-0 pointer-events-none opacity-[0.025]" style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }} />
        <div className="relative z-10 max-w-5xl mx-auto flex flex-col gap-12">
          {/* Section header */}
          <div className="text-center flex flex-col gap-3 scroll-reveal">
            <span className="text-[#E8B84B] text-xs uppercase tracking-widest font-semibold font-mono">
              Tính năng nổi bật
            </span>
            <h2
              className="text-3xl sm:text-4xl font-bold text-white"
              style={{ fontFamily: 'var(--font-lora), Lora, serif' }}
            >
              Mọi thứ bạn cần trong một nền tảng
            </h2>
            <p className="text-white/50 max-w-xl mx-auto text-base">
              Từ diễn đàn hỏi-đáp, blog chia sẻ đến render công thức toán học — LensMath hỗ trợ tất cả.
            </p>
          </div>

          {/* Feature cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {FEATURES.map((feat, i) => (
              <Link
                key={i}
                href={feat.href}
                className={`group relative flex flex-col gap-4 p-7 rounded-2xl border ${feat.border} bg-gradient-to-br ${feat.color} backdrop-blur-sm hover:border-opacity-60 hover:-translate-y-1.5 hover:shadow-[0_12px_40px_rgba(0,0,0,0.3)] transition-all duration-300 cursor-pointer scroll-reveal`}
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center bg-white/5 border border-white/10 ${feat.iconColor}`}>
                  {feat.icon}
                </div>
                <div>
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${feat.badgeColor} mb-2 inline-block`}>
                    {feat.badge}
                  </span>
                  <h3 className="text-lg font-bold text-white mt-1.5 mb-2">{feat.title}</h3>
                  <p className="text-sm text-white/55 leading-relaxed">{feat.description}</p>
                </div>
                <div className="mt-auto flex items-center gap-1 text-xs font-semibold text-white/40 group-hover:text-white/70 transition-colors">
                  Tìm hiểu thêm
                  <ArrowRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════
          LATEST POSTS SECTION
      ══════════════════════════════════════════════════ */}
      <section className="py-20 px-6 bg-gradient-to-b from-[#141D30] to-[#1A2238] relative">
        <div className="max-w-5xl mx-auto flex flex-col gap-10">
          {/* Header */}
          <div className="flex items-end justify-between scroll-reveal">
            <div className="flex flex-col gap-2">
              <span className="text-[#E8B84B] text-xs uppercase tracking-widest font-semibold font-mono">
                Bài viết mới nhất
              </span>
              <h2
                className="text-2xl sm:text-3xl font-bold text-white"
                style={{ fontFamily: 'var(--font-lora), Lora, serif' }}
              >
                Khám phá bài viết từ cộng đồng
              </h2>
            </div>
            <Link
              href="/blog"
              className="hidden sm:flex items-center gap-1.5 text-sm font-semibold text-[#E8B84B] hover:text-[#F0CC70] transition-colors shrink-0"
            >
              Xem tất cả
              <ArrowRight size={14} />
            </Link>
          </div>

          {/* Cards grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {loadingPosts
              ? Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="scroll-reveal">
                  <PostCardSkeleton />
                </div>
              ))
              : latestPosts.length > 0
                ? latestPosts.map((post) => (
                  <div key={post.id} className="scroll-reveal">
                    <PostCard post={post} />
                  </div>
                ))
                : (
                  <div className="col-span-3 text-center py-16 text-white/30 flex flex-col items-center gap-3 scroll-reveal">
                    <FileText size={40} className="opacity-30" />
                    <p>Chưa có bài viết nào. Hãy là người đầu tiên chia sẻ!</p>
                    <Link
                      href="/editor"
                      className="mt-2 px-5 py-2 text-sm font-semibold rounded-lg bg-[#E8B84B] text-[#1A1E2C] hover:bg-[#F0CC70] transition-colors"
                    >
                      Viết bài ngay
                    </Link>
                  </div>
                )}
          </div>

          {/* Mobile view all */}
          <div className="flex sm:hidden justify-center scroll-reveal">
            <Link
              href="/blog"
              className="flex items-center gap-1.5 text-sm font-semibold text-[#E8B84B] hover:text-[#F0CC70] transition-colors"
            >
              Xem tất cả bài viết
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════
          LEADERBOARD SECTION
      ══════════════════════════════════════════════════ */}
      <section className="py-20 px-6 bg-[#0E1520] relative overflow-hidden">
        <div className="max-w-5xl mx-auto flex flex-col gap-10">
          <div className="text-center flex flex-col gap-3 scroll-reveal">
            <span className="text-[#E8B84B] text-xs uppercase tracking-widest font-semibold font-mono flex items-center justify-center gap-1.5">
              <Trophy size={14} /> Bảng Vàng Cống Hiến
            </span>
            <h2
              className="text-3xl sm:text-4xl font-bold text-white"
              style={{ fontFamily: 'var(--font-lora), Lora, serif' }}
            >
              Top Thành Viên Tích Cực
            </h2>
            <p className="text-white/50 text-sm max-w-xl mx-auto">
              Vinh danh những thành viên có nhiều đóng góp xuất sắc, giải đáp toán học và lan toả tri thức trong cộng đồng LensMath.
            </p>
          </div>

          <div className="max-w-2xl mx-auto w-full scroll-reveal">
            <LeaderboardWidget limit={5} />
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════
          MATH SHOWCASE SECTION
      ══════════════════════════════════════════════════ */}
      <section className="py-20 px-6 bg-gradient-to-b from-[#1A2238] to-[#0E1520] relative overflow-hidden">
        {/* Decorative radial */}
        <div className="absolute inset-0 pointer-events-none" style={{
          background: 'radial-gradient(ellipse 60% 50% at 50% 50%, rgba(232,184,75,0.05) 0%, transparent 70%)',
        }} />

        <div className="relative z-10 max-w-5xl mx-auto flex flex-col gap-12">
          {/* Header */}
          <div className="text-center flex flex-col gap-3 scroll-reveal">
            <span className="text-[#E8B84B] text-xs uppercase tracking-widest font-semibold font-mono">
              Sức mạnh LaTeX
            </span>
            <h2
              className="text-3xl sm:text-4xl font-bold text-white"
              style={{ fontFamily: 'var(--font-lora), Lora, serif' }}
            >
              Toán học đẹp đến từng chi tiết
            </h2>
            <p className="text-white/50 max-w-xl mx-auto">
              Viết công thức với LaTeX, nhìn thấy kết quả render chuẩn xác ngay lập tức.
            </p>
          </div>

          {/* Formula grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {MATH_EXAMPLES.map((ex, i) => (
              <div
                key={i}
                className="group p-5 rounded-2xl border border-white/8 bg-white/[0.03] hover:border-[#E8B84B]/40 hover:bg-white/[0.06] hover:shadow-[0_0_24px_rgba(232,184,75,0.08)] transition-all duration-300 cursor-default scroll-reveal"
              >
                <div className="flex items-center gap-2 mb-3">
                  <Tag size={11} className="text-white/30 group-hover:text-[#E8B84B] transition-colors" />
                  <span className="text-xs font-semibold text-white/40 group-hover:text-[#E8B84B] transition-colors">
                    {ex.label}
                  </span>
                </div>
                <div className="overflow-x-auto [&_.katex]:!text-white [&_.katex-html]:!text-white [&_.markdown-body]:!bg-transparent [&_.prose]:!bg-transparent py-1">
                  <MarkdownRenderer content={ex.formula} className="!prose-invert" />
                </div>
              </div>
            ))}
          </div>

          {/* LaTeX hint with fixed compact height avoiding excess div space */}
          <div className="flex items-center justify-center gap-3 text-xs text-white/40 flex-wrap scroll-reveal">
            <div className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 font-mono text-white/80 leading-normal">$E = mc^2$</div>
            <span className="text-white/40 font-mono text-xs">→ renders as →</span>
            <div className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center [&_.markdown-body]:!bg-transparent [&_.markdown-body_p]:!m-0 [&_.markdown-body_p]:!p-0 [&_.markdown-body_p]:!leading-normal [&_.katex]:!text-white/90">
              <MarkdownRenderer content="$E = mc^2$" className="!prose-invert" />
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════
          CTA SECTION
      ══════════════════════════════════════════════════ */}
      <section className="py-20 px-6 bg-gradient-to-b from-[#0E1520] to-[#1E2A45] relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none" style={{
          background: 'radial-gradient(ellipse 50% 60% at 50% 100%, rgba(232,184,75,0.08) 0%, transparent 60%)',
        }} />
        <div className="relative z-10 max-w-2xl mx-auto text-center flex flex-col gap-8 scroll-reveal">
          <div className="flex flex-col gap-4">
            <span className="text-[#E8B84B] text-xs uppercase tracking-widest font-semibold font-mono">
              Tham gia cộng đồng
            </span>
            <h2
              className="text-3xl sm:text-4xl font-bold text-white leading-tight"
              style={{ fontFamily: 'var(--font-lora), Lora, serif' }}
            >
              Bắt đầu gia nhập diễn đàn {' '}
              <span style={{ color: '#E8B84B' }}>toán học</span> ngay hôm nay
            </h2>
            <p className="text-white/55 text-base leading-relaxed">
              Miễn phí. Không giới hạn lượt đọc. Đăng ký để viết bài, chia sẻ và kết nối với những thành viên yêu toán học khác.
            </p>
          </div>

          {user ? (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/editor"
                className="group flex items-center gap-2 px-7 py-3.5 rounded-xl font-bold text-sm bg-[#E8B84B] hover:bg-[#F0CC70] text-[#1A1E2C] shadow-[0_0_32px_rgba(232,184,75,0.35)] hover:shadow-[0_0_48px_rgba(232,184,75,0.5)] transition-all duration-200 hover:-translate-y-0.5"
              >
                <FileText size={16} />
                Viết bài mới
                <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
              </Link>
              <Link
                href="/blog"
                className="flex items-center gap-2 px-7 py-3.5 rounded-xl font-bold text-sm border border-white/20 text-white/80 hover:text-white hover:bg-white/8 hover:border-white/30 transition-all duration-200"
              >
                <BookOpen size={16} />
                Đọc bài viết
              </Link>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/auth/register"
                className="group flex items-center gap-2 px-7 py-3.5 rounded-xl font-bold text-sm bg-[#E8B84B] hover:bg-[#F0CC70] text-[#1A1E2C] shadow-[0_0_32px_rgba(232,184,75,0.35)] hover:shadow-[0_0_48px_rgba(232,184,75,0.5)] transition-all duration-200 hover:-translate-y-0.5"
              >
                <Users size={16} />
                Đăng ký miễn phí
                <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
              </Link>
              <Link
                href="/auth/login"
                className="flex items-center gap-2 px-7 py-3.5 rounded-xl font-bold text-sm border border-white/20 text-white/80 hover:text-white hover:bg-white/8 hover:border-white/30 transition-all duration-200"
              >
                Đăng nhập
              </Link>
            </div>
          )}

          {/* Trust badges */}
          <div className="flex items-center justify-center gap-6 text-xs text-white/30 flex-wrap">
            {['Hoàn toàn miễn phí', 'Không quảng cáo', 'Cộng đồng thân thiện', 'LaTeX hỗ trợ đầy đủ'].map((badge, i) => (
              <span key={i} className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#E8B84B]/50" />
                {badge}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* UNIFIED FOOTER */}
      <AppFooter variant="dark" />
    </div>
  );
}

// ─── Default export with Suspense (required for useSearchParams) ──────────────
export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#141D30]">
          <div className="flex flex-col items-center gap-3 text-white/40">
            <div className="w-8 h-8 border-2 border-white/20 border-t-[#E8B84B] rounded-full animate-spin" />
            <span className="text-sm font-mono">Đang tải...</span>
          </div>
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
