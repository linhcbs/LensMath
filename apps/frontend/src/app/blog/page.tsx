'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { postsApi, Post } from '@/lib/api';
import { AppHeader } from '@/components/AppHeader';
import { AppFooter } from '@/components/AppFooter';
import { MathExcerpt } from '@/components/MathExcerpt';
import { LeaderboardWidget } from '@/components/LeaderboardWidget';
import { CreditBadge } from '@/lib/badges';
import {
  Search, Tag as TagIcon, BookOpen, Calendar, RefreshCw,
  X, Edit3, Globe, Trash2, Eye, MessageSquare, ArrowUpDown,
  ChevronLeft, ChevronRight, AlertCircle, Plus, SlidersHorizontal,
} from 'lucide-react';

// ─── Sort options ─────────────────────────────────────────────────────────────
const SORT_OPTIONS = [
  { value: 'date', label: 'Ngày đăng', icon: Calendar },
  { value: 'views', label: 'Lượt xem', icon: Eye },
  { value: 'comments', label: 'Số comment', icon: MessageSquare },
] as const;

const POPULAR_TAGS = ['calculus', 'geometry', 'algebra', 'linear-algebra', 'physics', 'photography', 'art'];

function StatPill({ icon: Icon, value, label }: { icon: React.ElementType; value: number; label: string }) {
  return (
    <span className="flex items-center gap-1 text-[11px] text-gray-400 font-medium" title={label}>
      <Icon size={11} className="opacity-70" />
      {value}
    </span>
  );
}

function BlogListContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, accessToken } = useAuth();

  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);

  // Multi-tag input state
  const [customTagInput, setCustomTagInput] = useState('');

  // URL-driven filters
  const searchTerm = searchParams.get('search') || '';
  const tagsParam = searchParams.get('tags') || searchParams.get('tag') || '';
  const selectedTags = tagsParam ? tagsParam.split(',').map(t => t.trim()).filter(Boolean) : [];

  const sortBy = (searchParams.get('sortBy') || 'date') as 'date' | 'views' | 'comments';
  const page = Number(searchParams.get('page')) || 1;

  const [searchInput, setSearchInput] = useState(searchTerm);
  const [totalPages, setTotalPages] = useState(1);
  const [totalPosts, setTotalPosts] = useState(0);

  useEffect(() => { setSearchInput(searchTerm); }, [searchTerm]);

  useEffect(() => {
    const fetchPosts = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await postsApi.list({
          search: searchTerm || undefined,
          tags: selectedTags.length > 0 ? selectedTags : undefined,
          status: 'PUBLISHED',
          page,
          limit: 9,
          sortBy,
        });
        setPosts(response.posts);
        setTotalPages(response.meta.totalPages);
        setTotalPosts(response.meta.total);
      } catch {
        setError('Không thể tải danh sách bài viết. Vui lòng thử lại sau.');
      } finally {
        setLoading(false);
      }
    };
    fetchPosts();
  }, [searchTerm, tagsParam, sortBy, page]);

  // ── URL helpers ─────────────────────────────────────────────────────────────
  const updateQueryParams = (updates: { search?: string; tags?: string[]; sortBy?: string; page?: number }) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', (updates.page ?? 1).toString());

    if (updates.search !== undefined) {
      if (updates.search) params.set('search', updates.search);
      else params.delete('search');
    }

    if (updates.tags !== undefined) {
      params.delete('tag'); // clear legacy single tag
      if (updates.tags.length > 0) params.set('tags', updates.tags.join(','));
      else params.delete('tags');
    }

    if (updates.sortBy !== undefined) {
      if (updates.sortBy) params.set('sortBy', updates.sortBy);
      else params.delete('sortBy');
    }

    router.replace(`/blog?${params.toString()}`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateQueryParams({ search: searchInput.trim() });
  };

  const handleToggleTag = (tagToToggle: string) => {
    const normalized = tagToToggle.trim().toLowerCase().replace(/^#/, '');
    if (!normalized) return;
    const newTags = selectedTags.includes(normalized)
      ? selectedTags.filter((t) => t !== normalized)
      : [...selectedTags, normalized];
    updateQueryParams({ tags: newTags });
  };

  const handleAddCustomTag = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = customTagInput.trim().toLowerCase().replace(/^#/, '');
    if (!normalized) return;
    if (!selectedTags.includes(normalized)) {
      updateQueryParams({ tags: [...selectedTags, normalized] });
    }
    setCustomTagInput('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    updateQueryParams({ tags: selectedTags.filter((t) => t !== tagToRemove) });
  };

  const handleSortChange = (val: string) => updateQueryParams({ sortBy: val });
  const handlePageChange = (newPage: number) => updateQueryParams({ page: newPage });

  const handleClearFilters = () => {
    const params = new URLSearchParams();
    if (sortBy && sortBy !== 'date') params.set('sortBy', sortBy);
    router.replace(`/blog${params.toString() ? '?' + params.toString() : ''}`);
  };

  // ── Post actions (Admin) ─────────────────────────────────────────────────────
  const handleDelete = async (postId: string, title: string) => {
    if (!accessToken || !window.confirm(`Xoá bài viết "${title}"?\nHành động này không thể hoàn tác.`)) return;
    setDeletingId(postId);
    try {
      await postsApi.delete(postId, accessToken);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      setTotalPosts((n) => n - 1);
    } catch {
      setError('Không thể xoá bài viết.');
    } finally {
      setDeletingId(null);
    }
  };

  const isAdmin = user?.role === 'ADMIN';
  const hasFilters = !!(searchTerm || selectedTags.length > 0);

  // Sidebar filter JSX (shared between desktop and mobile drawer)
  const filterSidebar = (
    <div className="space-y-6">
      {/* Search */}
      <form onSubmit={handleSearchSubmit} className="space-y-2">
        <label className="form-label text-xs">Tìm kiếm từ khóa</label>
        <div className="form-input-wrapper">
          <input
            type="text"
            placeholder="Nhập từ khóa..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="form-input h-10 pr-10"
          />
          <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#1A1E2C]">
            <Search size={16} />
          </button>
        </div>
      </form>

      {/* Sort */}
      <div className="space-y-2">
        <span className="form-label text-xs flex items-center gap-1.5">
          <ArrowUpDown size={16} className="text-[#E8B84B] inline mr-2 mb-1" />
          <b className="text-xs inline">Sắp xếp theo</b>
        </span>
        <div className="flex flex-col gap-1.5">
          {SORT_OPTIONS.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              onClick={() => { handleSortChange(value); setFilterOpen(false); }}
              className={`px-3 py-2 text-left text-xs font-semibold rounded-lg border transition-all flex items-center gap-1.5 ${sortBy === value
                ? 'bg-[#1E2A45] border-[#1E2A45] text-white shadow-sm'
                : 'bg-white border-[#E2E4EA] text-[#5A6178] hover:border-[#1E2A45]/30'
                }`}
            >
              <Icon size={12} />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Multi-Tag Search */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="form-label text-xs flex items-center gap-1.5">
            <TagIcon size={16} className="text-[#E8B84B] inline mr-2 mb-1" />
            <b className="text-xs inline">Lọc theo Tags</b>
          </span>
          {hasFilters && (
            <button
              onClick={() => { handleClearFilters(); setFilterOpen(false); }}
              className="text-xs font-semibold text-red-500 hover:underline flex items-center gap-0.5"
            >
              <X size={12} />
              Xóa lọc
            </button>
          )}
        </div>

        {/* Active selected tags */}
        {selectedTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 p-2 bg-[#1E2A45]/5 rounded-xl border border-[#1E2A45]/10">
            {selectedTags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-[#1E2A45] text-white shadow-sm"
              >
                #{tag}
                <button
                  onClick={() => handleRemoveTag(tag)}
                  className="hover:text-[#E8B84B] transition-colors"
                  title="Bỏ tag này"
                >
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Custom tag input form */}
        <form onSubmit={handleAddCustomTag} className="flex gap-1.5">
          <input
            type="text"
            placeholder="Nhập tag khác..."
            value={customTagInput}
            onChange={(e) => setCustomTagInput(e.target.value)}
            className="form-input h-10 text-xs py-1.5 flex-1"
          />
          <button
            type="submit"
            className="px-2.5 h-10 py-1.5 bg-[#1E2A45] hover:bg-[#2A3A5E] text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1 shrink-0"
            title="Thêm tag vào bộ lọc"
          >
            <Plus size={10} />
            Thêm
          </button>
        </form>

        {/* Popular tags buttons */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-gray-400">Gợi ý tag phổ biến:</span>
          <div className="flex flex-wrap gap-1.5">
            {POPULAR_TAGS.map((tag) => {
              const isSelected = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  onClick={() => handleToggleTag(tag)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-all ${isSelected
                    ? 'bg-[#E8B84B] border-[#E8B84B] text-[#1A1E2C] shadow-sm font-bold'
                    : 'bg-white border-[#E2E4EA] text-[#5A6178] hover:border-[#1E2A45]/30'
                    }`}
                >
                  #{tag}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Leaderboard widget in blog sidebar */}
      <LeaderboardWidget limit={5} className="mt-6 shadow-sm" />
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] page-fade-in">
      <AppHeader pageName="Blog" />

      {/* ── Mobile filter drawer overlay ── */}
      {filterOpen && (
        <>
          <div
            className="fixed inset-0 bg-black/40 z-40 lg:hidden"
            onClick={() => setFilterOpen(false)}
          />
          <div className="fixed top-0 right-0 h-full w-[85vw] max-w-sm bg-white z-50 shadow-2xl flex flex-col lg:hidden overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 bg-[#1E2A45] text-white shrink-0">
              <div className="flex items-center gap-2 font-bold text-sm">
                <SlidersHorizontal size={16} className="text-[#E8B84B]" />
                Lọc & Tìm kiếm
              </div>
              <button onClick={() => setFilterOpen(false)} className="p-1 hover:bg-white/10 rounded-lg">
                <X size={18} />
              </button>
            </div>
            <div className="p-5 flex-1">{filterSidebar}</div>
          </div>
        </>
      )}

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {/* Page heading */}
        <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E2E4EA] pb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E2A45] font-serif tracking-tight sm:text-4xl">
              LensMath Blog
            </h1>
            <p className="text-sm text-[#5A6178] mt-2">
              Các bài phân tích toán học trực quan, chia sẻ nghiên cứu, hướng dẫn giải bài và kết nối toán học với nghệ thuật thị giác.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {/* Mobile filter button */}
            <button
              onClick={() => setFilterOpen(true)}
              className="lg:hidden flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-lg border border-[#1E2A45] text-[#1E2A45] hover:bg-[#1E2A45]/5 transition-colors relative"
            >
              <SlidersHorizontal size={14} />
              Lọc & Tìm kiếm
              {hasFilters && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-[#E8B84B] text-[#1A1E2C] text-[9px] font-bold rounded-full flex items-center justify-center">
                  {selectedTags.length + (searchTerm ? 1 : 0)}
                </span>
              )}
            </button>
            {user && (
              <Link
                href="/editor"
                className="btn btn-outline border-[#1E2A45] text-[#1E2A45] hover:bg-[#1E2A45]/5 py-2.5 px-4 sm:px-6 font-bold rounded-lg flex items-center gap-2"
              >
                <BookOpen size={16} />
                <span className="hidden sm:inline">Bắt đầu Soạn thảo</span>
                <span className="sm:hidden">Soạn bài</span>
              </Link>
            )}
          </div>
        </div>

        {error && (
          <div className="mb-6 flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">
            <AlertCircle size={16} className="shrink-0" />
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 mb-10">
          {/* ── Sidebar (desktop only) ── */}
          <div className="hidden lg:block lg:col-span-1">
            {filterSidebar}
          </div>

          {/* ── Post grid ── */}
          <div className="lg:col-span-3 min-w-0">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 bg-white border border-[#E2E4EA] rounded-2xl shadow-sm">
                <RefreshCw className="w-10 h-10 animate-spin text-[#E8B84B] mb-4" />
                <p className="text-gray-500 font-medium">Đang tải danh sách bài viết...</p>
              </div>
            ) : posts.length === 0 ? (
              <div className="text-center py-20 bg-white border border-[#E2E4EA] rounded-2xl shadow-sm">
                <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-bold text-[#1E2A45] font-serif">Chưa có bài viết nào</h3>
                <p className="text-gray-500 mt-1 max-w-sm mx-auto">
                  Không tìm thấy bài viết phù hợp với tiêu chí lọc của bạn.
                </p>
              </div>
            ) : (
              <div className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {posts.map((post) => {
                    const canManage = isAdmin || (user && user.id === post.authorId);
                    return (
                      <article
                        key={post.id}
                        className="bg-white border border-[#E2E4EA] hover:border-[#E8B84B]/50 hover:shadow-md rounded-2xl overflow-hidden flex flex-col transition-all group"
                      >
                        {/* Cover */}
                        <Link href={`/blog/${post.slug}`} className="block relative aspect-video bg-gray-100 overflow-hidden">
                          {post.coverImageUrl ? (
                            <img
                              src={post.coverImageUrl}
                              alt={post.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 bg-gradient-to-b from-slate-100 to-slate-200">
                              <BookOpen className="w-12 h-12 stroke-1 mb-2 opacity-50" />
                              <span className="text-xs font-medium font-mono uppercase tracking-wider opacity-65">LensMath</span>
                            </div>
                          )}
                          <span className="absolute top-3 left-3 bg-[#1E2A45]/80 text-[#FAF9F6] text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider backdrop-blur-sm">
                            {post.locale}
                          </span>
                        </Link>

                        {/* Body */}
                        <div className="p-5 flex-1 flex flex-col">
                          {/* Tags */}
                          {post.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mb-3">
                              {post.tags.map((tag) => (
                                <button
                                  key={tag.id}
                                  onClick={() => handleToggleTag(tag.name)}
                                  className="text-[10px] font-bold text-[#E8B84B] hover:underline uppercase tracking-wider"
                                >
                                  #{tag.name}
                                </button>
                              ))}
                            </div>
                          )}

                          <h2 className="text-lg font-bold text-[#1E2A45] font-serif leading-tight group-hover:text-[#E8B84B] transition-colors line-clamp-2">
                            <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                          </h2>

                          <div className="mt-2 line-clamp-3 flex-1">
                            <MathExcerpt content={post.content} maxLength={150} />
                          </div>

                          {/* Meta row */}
                          <div className="border-t border-[#E2E4EA] mt-4 pt-3 flex items-center justify-between text-xs text-[#8B91A5] flex-wrap gap-2">
                            <Link
                              href={`/user/${post.author.username}`}
                              className="flex items-center gap-1.5 hover:underline group"
                              title={`Xem hồ sơ của ${post.author.username}`}
                            >
                              <div className="w-6 h-6 rounded-full bg-[#1E2A45] text-white flex items-center justify-center font-bold text-[10px] overflow-hidden group-hover:ring-1 group-hover:ring-[#E8B84B] shrink-0">
                                {post.author.avatarUrl ? (
                                  <img src={post.author.avatarUrl} alt={post.author.username} className="w-full h-full object-cover" />
                                ) : (
                                  post.author.username.substring(0, 2).toUpperCase()
                                )}
                              </div>
                              <span className="font-semibold text-gray-700 group-hover:text-[#1E2A45]">{post.author.displayName || post.author.username}</span>
                              <CreditBadge creditPoints={post.author.creditPoints || 0} size="xs" />
                            </Link>
                            {/* Stats */}
                            <div className="flex items-center gap-2">
                              <StatPill icon={Eye} value={post.viewCount ?? 0} label="Lượt xem" />
                              <span className="text-gray-200">·</span>
                              <StatPill icon={MessageSquare} value={post._count?.comments ?? 0} label="Bình luận" />
                              <span className="text-gray-200">·</span>
                              <span className="flex items-center gap-1">
                                <Calendar size={11} className="opacity-70" />
                                {new Date(post.createdAt).toLocaleDateString('vi-VN')}
                              </span>
                            </div>
                          </div>

                          {/* Admin/Author action buttons */}
                          {canManage && (
                            <div className="mt-3 pt-3 border-t border-[#E2E4EA] flex gap-2">
                              <Link
                                href={`/editor?id=${post.id}`}
                                className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-bold rounded-lg border border-[#1E2A45]/30 text-[#1E2A45] hover:bg-[#1E2A45] hover:text-white transition-colors"
                              >
                                <Edit3 size={12} />
                                Sửa bài
                              </Link>
                              <button
                                onClick={() => handleDelete(post.id, post.title)}
                                disabled={deletingId === post.id}
                                className="flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg border border-red-200 text-red-500 hover:bg-red-50 transition-colors disabled:opacity-60"
                                title="Xoá bài viết"
                              >
                                {deletingId === post.id ? <RefreshCw size={12} className="animate-spin" /> : <Trash2 size={12} />}
                              </button>
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex justify-center items-center gap-3 pt-6 border-t border-[#E2E4EA]">
                    <button
                      onClick={() => handlePageChange(Math.max(1, page - 1))}
                      disabled={page === 1}
                      className="flex items-center gap-1 px-4 py-2 text-xs font-bold rounded-lg border border-[#E2E4EA] bg-white text-[#5A6178] hover:border-[#1E2A45]/30 disabled:opacity-50 transition-colors"
                    >
                      <ChevronLeft size={14} />
                      Trang trước
                    </button>
                    <span className="text-xs text-[#5A6178] font-bold font-mono">
                      Trang {page} / {totalPages}
                    </span>
                    <button
                      onClick={() => handlePageChange(Math.min(totalPages, page + 1))}
                      disabled={page === totalPages}
                      className="flex items-center gap-1 px-4 py-2 text-xs font-bold rounded-lg border border-[#E2E4EA] bg-white text-[#5A6178] hover:border-[#1E2A45]/30 disabled:opacity-50 transition-colors"
                    >
                      Trang sau
                      <ChevronRight size={14} />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      <AppFooter variant="light" />
    </div>
  );
}

export default function BlogListPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6]">
        <div className="text-center">
          <RefreshCw className="w-10 h-10 animate-spin text-[#E8B84B] mx-auto mb-4" />
          <p className="text-[#5A6178] font-medium">Đang tải...</p>
        </div>
      </div>
    }>
      <BlogListContent />
    </Suspense>
  );
}
