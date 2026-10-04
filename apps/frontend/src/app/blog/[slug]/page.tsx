'use client';

import React, { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { postsApi, Post, ApiError } from '@/lib/api';
import { MarkdownRenderer } from '@/components/MarkdownRenderer';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { AppHeader } from '@/components/AppHeader';
import { AppFooter } from '@/components/AppFooter';
import { CommentSection } from '@/components/CommentSection';
import ReportModal from '@/components/ReportModal';
import { CreditBadge } from '@/lib/badges';
import { Calendar, User as UserIcon, Tag as TagIcon, ChevronLeft, Edit, Trash2, Clock, Globe, ArrowUp, Film, Music, Download, FileText, RefreshCw, AlertTriangle, MessageSquare, Flag } from 'lucide-react';

interface BlogDetailPageProps {
  params: Promise<{ slug: string }>;
}

export default function BlogDetailPage({ params }: BlogDetailPageProps) {
  const router = useRouter();
  const { slug } = use(params);
  const { user, accessToken } = useAuth();

  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [error, setError] = useState('');
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const [headings, setHeadings] = useState<Array<{ level: number; text: string; id: string }>>([]);

  const slugify = (text: string) => {
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  };

  const extractHeadings = (markdown: string) => {
    const headingRegex = /^(#{1,3})\s+(.+)$/gm;
    const list: Array<{ level: number; text: string; id: string }> = [];
    let match;
    // We clean markdown headers from bold, italics, math symbols
    while ((match = headingRegex.exec(markdown)) !== null) {
      const level = match[1].length;
      const rawText = match[2].trim();
      const cleanText = rawText
        .replace(/\$/g, '')
        .replace(/`|\[|\]|\(|\)/g, '')
        .trim();
      list.push({
        level,
        text: cleanText,
        id: slugify(cleanText),
      });
    }
    return list;
  };

  useEffect(() => {
    const fetchPost = async () => {
      setLoading(true);
      setError('');
      try {
        const result = await postsApi.get(slug);
        setPost(result);
        setHeadings(extractHeadings(result.content));
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
          setError('Không tìm thấy bài viết này trong hệ thống.');
        } else {
          setError('Có lỗi xảy ra khi tải bài viết.');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchPost();
  }, [slug]);

  // View count increment logic: trigger view count register only after staying on page > 5 seconds
  useEffect(() => {
    if (!post?.id) return;

    const timer = setTimeout(() => {
      postsApi.registerView(post.id, accessToken || undefined)
        .then((res) => {
          if (res && res.incremented) {
            setPost((prev) => prev ? { ...prev, viewCount: res.viewCount } : null);
          }
        })
        .catch(() => { /* ignore view errors silently */ });
    }, 5000);

    return () => clearTimeout(timer);
  }, [post?.id, accessToken]);

  const handleDelete = async () => {
    if (!post || !accessToken) return;
    if (!window.confirm('Bạn có chắc chắn muốn xoá bài viết này không?')) return;

    setDeleteLoading(true);
    try {
      await postsApi.delete(post.id, accessToken);
      router.push('/blog');
    } catch (err) {
      alert('Không thể xoá bài viết. Vui lòng thử lại sau.');
    } finally {
      setDeleteLoading(false);
    }
  };

  const isAuthorOrAdmin = post && user && (post.authorId === user.id || user.role === 'ADMIN');

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6]">
        <div className="text-center">
          <RefreshCw className="w-10 h-10 animate-spin text-[#E8B84B] mx-auto mb-4" />
          <p className="text-[#5A6178] font-medium">Đang tải nội dung bài viết...</p>
        </div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6] p-4">
        <div className="max-w-md w-full bg-white border border-[#E2E4EA] rounded-2xl p-8 text-center shadow-lg">
          <AlertTriangle className="w-16 h-16 text-[#EF4444] mx-auto mb-4" />
          <h2 className="text-xl font-bold text-[#1E2A45] mb-2 font-serif">Lỗi tải bài viết</h2>
          <p className="text-[#5A6178] mb-6">{error || 'Bài viết không tồn tại.'}</p>
          <Link href="/blog" className="btn btn-primary py-2.5">
            Quay lại trang Blog
          </Link>
        </div>
      </div>
    );
  }

  // Detect file media type to display appropriately in Attachments
  const getMediaComponent = (url: string) => {
    const ext = url.split('.').pop()?.toLowerCase();
    if (!ext) return null;

    if (['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp'].includes(ext)) {
      return (
        <div className="mt-2 rounded-lg border overflow-hidden max-w-md shadow-sm">
          <img src={url} alt="Attached Media" className="w-full h-auto" />
        </div>
      );
    } else if (['mp4', 'webm'].includes(ext)) {
      return (
        <div className="mt-2 rounded-lg border overflow-hidden max-w-lg shadow-sm">
          <video src={url} controls className="w-full h-auto" />
        </div>
      );
    } else if (['mp3', 'wav', 'ogg'].includes(ext)) {
      return (
        <div className="mt-2 max-w-md">
          <audio src={url} controls className="w-full" />
        </div>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6]">
      {/* Header / Navbar */}
      <AppHeader pageName="Trang chủ" />

      {/* Hero Banner with Cover image */}
      {post.coverImageUrl && (
        <div className="w-full h-[300px] md:h-[400px] relative bg-slate-900">
          <img
            src={post.coverImageUrl}
            alt={post.title}
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#FAF9F6] to-transparent" />
        </div>
      )}

      {/* Main post layout */}
      <div className="flex-1 max-w-6xl w-full mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Left Side: Article Content */}
        <main className={`${headings.length > 0 ? 'lg:col-span-3' : 'lg:col-span-4'} space-y-6`}>
          {/* Breadcrumb & Actions */}
          <div className="flex items-center justify-between flex-wrap gap-4">
            <Link
              href="/blog"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#5A6178] hover:text-[#1E2A45] transition-colors"
            >
              <ChevronLeft size={16} />
              Quay lại danh sách blog
            </Link>

            <div className="flex items-center gap-2">
              {isAuthorOrAdmin ? (
                <>
                  <button
                    onClick={() => router.push(`/editor?id=${post.id}`)}
                    className="btn btn-outline border-blue-600 text-blue-600 hover:bg-blue-50 py-1.5 px-3.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 w-auto"
                  >
                    <Edit size={14} />
                    Sửa bài
                  </button>
                  <button
                    onClick={handleDelete}
                    disabled={deleteLoading}
                    className="btn btn-outline border-red-600 text-red-600 hover:bg-red-50 py-1.5 px-3.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 w-auto whitespace-nowrap"
                  >
                    {deleteLoading ? (
                      <RefreshCw size={14} className="animate-spin" />
                    ) : (
                      <Trash2 size={14} />
                    )}
                    Xoá bài
                  </button>
                </>
              ) : user ? (
                <button
                  onClick={() => setIsReportModalOpen(true)}
                  className="btn btn-outline border-red-600 text-red-600 hover:bg-red-50 py-1.5 px-3.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 w-auto"
                >
                  <Flag size={14} />
                  Báo cáo
                </button>
              ) : null}
            </div>
          </div>

          {/* Article Info */}
          <div className="space-y-4">
            {post.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {post.tags.map((tag) => (
                  <span
                    key={tag.id}
                    className="px-2.5 py-0.5 bg-[#E8B84B]/15 text-[#C99A2E] border border-[#E8B84B]/20 text-xs font-bold rounded-full"
                  >
                    #{tag.name}
                  </span>
                ))}
              </div>
            )}

            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#1E2A45] font-serif leading-tight">
              {post.title}
            </h1>

            {/* Author Card & Meta */}
            <div className="flex flex-wrap items-center gap-4 py-4 border-y border-[#E2E4EA] text-sm text-[#5A6178]">
              <Link
                href={`/user/${post.author.username}`}
                className="flex items-center gap-3 group rounded-xl p-1 -m-1 hover:bg-white/80 transition-all"
                title={`Xem trang cá nhân của ${post.author.displayName || post.author.username}`}
              >
                <div className="w-10 h-10 rounded-full bg-[#1E2A45] text-white flex items-center justify-center font-bold text-sm overflow-hidden border border-[#E2E4EA] group-hover:ring-2 group-hover:ring-[#E8B84B] transition-all">
                  {post.author.avatarUrl ? (
                    <img src={post.author.avatarUrl} alt={post.author.username} className="w-full h-full object-cover" />
                  ) : (
                    post.author.username.substring(0, 2).toUpperCase()
                  )}
                </div>
                <div>
                  <div className="font-bold text-gray-900 group-hover:text-[#1E2A45] group-hover:underline transition-colors flex items-center gap-1.5 flex-wrap">
                    <span>{post.author.displayName || post.author.username}</span>
                    <span className="text-xs text-[#E8B84B] font-mono">@{post.author.username}</span>
                    <CreditBadge creditPoints={post.author.creditPoints || 0} size="xs" />
                  </div>
                  <div className="text-xs text-gray-500 font-mono">Tác giả • Xem hồ sơ</div>
                </div>
              </Link>

              <div className="h-4 w-px bg-gray-200 hidden sm:block" />

              <div className="flex items-center gap-1.5">
                <Calendar size={15} />
                <span>{new Date(post.createdAt).toLocaleDateString('vi-VN')}</span>
              </div>

              <div className="h-4 w-px bg-gray-200 hidden sm:block" />

              <div className="flex items-center gap-1.5">
                <Globe size={15} />
                <span>Ngôn ngữ: <strong className="uppercase">{post.locale}</strong></span>
              </div>

              <div className="h-4 w-px bg-gray-200 hidden sm:block" />

              <div className="flex items-center gap-1.5">
                <Clock size={15} />
                <span>Trạng thái: </span>
                <span className={`px-2 py-0.5 rounded text-xs font-bold ${post.status === 'PUBLISHED'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}>
                  {post.status === 'PUBLISHED' ? 'Công khai' : 'Bản nháp'}
                </span>
              </div>

              {/* Stats */}
              <div className="h-4 w-px bg-gray-200 hidden sm:block" />
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5 text-sm">
                  <ArrowUp size={15} className="text-[#E8B84B] rotate-45" />
                  <span className="font-bold text-[#1E2A45]">{post.viewCount ?? 0}</span>
                  <span className="text-xs">lượt xem</span>
                </span>
                <span className="text-gray-200">·</span>
                <span className="flex items-center gap-1.5 text-sm">
                  <MessageSquare size={14} className="text-[#E8B84B]" />
                  <span className="font-bold text-[#1E2A45]">{post._count?.comments ?? 0}</span>
                  <span className="text-xs">bình luận</span>
                </span>
              </div>
            </div>
          </div>

          {/* Rendered Post Content */}
          <article className="bg-white p-6 md:p-8 border border-[#E2E4EA] rounded-2xl shadow-sm leading-relaxed">
            <ErrorBoundary
              fallbackTitle="Lỗi hiển thị nội dung bài viết"
              fallbackMessage="Có lỗi không mong muốn khi dựng công thức toán học hoặc định dạng Markdown của bài viết này."
            >
              <MarkdownRenderer content={post.content} />
            </ErrorBoundary>
          </article>

          {/* ── Comment Section ── */}
          {post.status === 'PUBLISHED' && (
            <CommentSection postId={post.id} />
          )}

          {/* Attached Media Section */}
          {/* {post.mediaUrls.length > 0 && (
            <section className="bg-white p-6 border border-[#E2E4EA] rounded-2xl shadow-sm space-y-4">
              <h3 className="text-lg font-bold text-[#1E2A45] font-serif border-b pb-2 flex items-center gap-2">
                <Film size={18} className="text-[#E8B84B]" />
                Tệp tin &amp; Đính kèm truyền thông
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {post.mediaUrls.map((url, idx) => (
                  <div key={idx} className="bg-[#FAF9F6] border border-[#E2E4EA] rounded-xl p-4 flex flex-col justify-between space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-[#1E2A45]/5 rounded-lg text-[#1E2A45] mt-1">
                        {url.split('.').pop()?.toLowerCase() === 'mp3' ? <Music size={18} /> : <FileText size={18} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-gray-700 truncate">{url.split('/').pop()}</p>
                        <p className="text-[10px] text-gray-400 font-mono mt-0.5 uppercase">Định dạng: {url.split('.').pop()}</p>
                      </div>
                    </div>

                    {getMediaComponent(url)}

                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline py-1.5 px-3 text-xs w-full flex items-center justify-center gap-1"
                    >
                      <Download size={12} />
                      Mở trong tab mới
                    </a>
                  </div>
                ))}
              </div>
            </section>
          )} */}
        </main>

        {/* Right Side: Table of Contents Sidebar */}
        {headings.length > 0 && (
          <aside className="lg:col-span-1 hidden lg:block">
            <div className="sticky top-24 space-y-4 bg-white p-5 border border-[#E2E4EA] rounded-2xl shadow-sm">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#1E2A45] border-b pb-2 flex items-center gap-1.5">
                <FileText size={14} className="text-[#E8B84B]" />
                Mục lục bài viết
              </h3>
              <nav className="space-y-2 overflow-y-auto max-h-[350px] pr-2">
                {headings.map((heading, idx) => (
                  <a
                    key={idx}
                    href={`#${heading.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById(heading.id)?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className={`block text-xs font-medium text-[#5A6178] hover:text-[#E8B84B] transition-colors leading-normal ${heading.level === 1 ? 'pl-0 font-bold border-l-2 border-transparent hover:border-[#E8B84B] pl-2' : ''
                      } ${heading.level === 2 ? 'pl-4 border-l border-transparent hover:border-[#E8B84B]/40' : ''
                      } ${heading.level === 3 ? 'pl-8 text-gray-400 hover:text-gray-900' : ''
                      }`}
                  >
                    {heading.text}
                  </a>
                ))}
              </nav>

              <button
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="w-full btn btn-outline py-2 text-xs flex items-center justify-center gap-1 bg-[#FAF9F6]" style={{ width: "100%" }}
              >
                <ArrowUp size={12} />
                Lên đầu trang
              </button>
            </div>
          </aside>
        )}
      </div>

      {/* Footer */}
      <AppFooter variant="light" />

      {post && (
        <ReportModal
          isOpen={isReportModalOpen}
          onClose={() => setIsReportModalOpen(false)}
          entityType="post"
          entityId={post.id}
        />
      )}
    </div>
  );
}
