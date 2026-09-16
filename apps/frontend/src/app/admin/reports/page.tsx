'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import {
  reportsApi,
  GroupedReportEntity,
  TopReportedUser,
  ReportItem,
} from '@/lib/api';
import { AppHeader } from '@/components/AppHeader';
import { AppFooter } from '@/components/AppFooter';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  User,
  FileText,
  MessageSquare,
  Search,
  Filter,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Ban,
  Unlock,
  Star,
  Trash2,
  Send,
  Loader2,
  Info,
  Layers,
  Award,
} from 'lucide-react';

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'vừa xong';
  if (mins < 60) return `${mins} phút trước`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} ngày trước`;
  return new Date(dateStr).toLocaleDateString('vi-VN');
}

export default function AdminReportsPage() {
  const { user, accessToken, isLoading: authLoading } = useAuth();
  const router = useRouter();

  // Primary tab: 'queue' | 'leaderboard'
  const [activeTab, setActiveTab] = useState<'queue' | 'leaderboard'>('queue');

  // Queue state
  const [groups, setGroups] = useState<GroupedReportEntity[]>([]);
  const [stats, setStats] = useState({ totalReports: 0, pending: 0, resolved: 0, dismissed: 0 });
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [filterType, setFilterType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});

  // Leaderboard state
  const [topUsers, setTopUsers] = useState<TopReportedUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Modals state
  const [agreeModalTarget, setAgreeModalTarget] = useState<GroupedReportEntity | null>(null);
  const [dismissModalTarget, setDismissModalTarget] = useState<GroupedReportEntity | null>(null);
  const [userPenaltyTarget, setUserPenaltyTarget] = useState<TopReportedUser | null>(null);

  // Form states for Agree Modal
  const [banDuration, setBanDuration] = useState<'none' | '1d' | '3d' | '7d' | '10d' | '30d' | 'permanent'>('none');
  const [deductCredits, setDeductCredits] = useState<number>(0);
  const [deleteContent, setDeleteContent] = useState(true);
  const [agreeAdminNote, setAgreeAdminNote] = useState('');
  const [isSubmittingAgree, setIsSubmittingAgree] = useState(false);

  // Form states for Dismiss Modal
  const [dismissAdminNote, setDismissAdminNote] = useState('');
  const [isSubmittingDismiss, setIsSubmittingDismiss] = useState(false);

  // Form states for Direct User Penalty Modal
  const [penaltyAction, setPenaltyAction] = useState<'BAN' | 'UNBAN' | 'ADJUST_CREDITS'>('BAN');
  const [penaltyBanDuration, setPenaltyBanDuration] = useState<'1d' | '3d' | '7d' | '10d' | '30d' | 'permanent'>('3d');
  const [creditPointsDiff, setCreditPointsDiff] = useState<number>(-20);
  const [penaltyReason, setPenaltyReason] = useState('');
  const [isSubmittingPenalty, setIsSubmittingPenalty] = useState(false);

  // Alert message
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 5000);
  };

  const fetchGroupedReports = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const res = await reportsApi.getGrouped(
        {
          status: filterStatus !== 'ALL' ? filterStatus : undefined,
          type: filterType !== 'all' ? filterType : undefined,
          search: searchQuery.trim() || undefined,
        },
        accessToken
      );
      setGroups(res.groups);
      setStats(res.stats);
    } catch (err: any) {
      showToast('error', err?.message || 'Không thể tải danh sách báo cáo.');
    } finally {
      setLoading(false);
    }
  }, [accessToken, filterStatus, filterType, searchQuery]);

  const fetchTopUsers = useCallback(async () => {
    if (!accessToken) return;
    setLoadingUsers(true);
    try {
      const res = await reportsApi.getTopUsers(accessToken);
      setTopUsers(res);
    } catch (err: any) {
      showToast('error', err?.message || 'Không thể tải bảng xếp hạng người dùng.');
    } finally {
      setLoadingUsers(false);
    }
  }, [accessToken]);

  useEffect(() => {
    if (!authLoading) {
      if (!user || user.role !== 'ADMIN') {
        router.push('/');
      } else {
        fetchGroupedReports();
        fetchTopUsers();
      }
    }
  }, [user, authLoading, router, fetchGroupedReports, fetchTopUsers]);

  const toggleExpandCard = (key: string) => {
    setExpandedCards((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Submit Agree (Có vi phạm)
  const handleConfirmAgree = async () => {
    if (!agreeModalTarget || !accessToken) return;
    setIsSubmittingAgree(true);
    try {
      await reportsApi.resolve(
        {
          targetType: agreeModalTarget.targetType,
          targetId: agreeModalTarget.targetId,
          decision: 'AGREE',
          penalty: {
            banDuration,
            deductCredits,
            deleteContent: agreeModalTarget.targetType !== 'user' ? deleteContent : false,
          },
          adminNote: agreeAdminNote.trim() || undefined,
        },
        accessToken
      );
      showToast('success', 'Đã duyệt đồng thuận vi phạm và áp dụng hình phạt thành công.');
      setAgreeModalTarget(null);
      setAgreeAdminNote('');
      setBanDuration('none');
      setDeductCredits(0);
      fetchGroupedReports();
      fetchTopUsers();
    } catch (err: any) {
      showToast('error', err?.message || 'Có lỗi xảy ra khi duyệt báo cáo.');
    } finally {
      setIsSubmittingAgree(false);
    }
  };

  // Submit Dismiss (Không vi phạm)
  const handleConfirmDismiss = async () => {
    if (!dismissModalTarget || !accessToken) return;
    setIsSubmittingDismiss(true);
    try {
      await reportsApi.resolve(
        {
          targetType: dismissModalTarget.targetType,
          targetId: dismissModalTarget.targetId,
          decision: 'DISAGREE',
          adminNote: dismissAdminNote.trim() || undefined,
        },
        accessToken
      );
      showToast('success', 'Đã bác bỏ báo cáo (không đồng thuận vi phạm).');
      setDismissModalTarget(null);
      setDismissAdminNote('');
      fetchGroupedReports();
    } catch (err: any) {
      showToast('error', err?.message || 'Có lỗi xảy ra khi xử lý.');
    } finally {
      setIsSubmittingDismiss(false);
    }
  };

  // Submit User Penalty Direct
  const handleConfirmUserPenalty = async () => {
    if (!userPenaltyTarget || !accessToken) return;
    setIsSubmittingPenalty(true);
    try {
      await reportsApi.handleUserPenalty(
        {
          userId: userPenaltyTarget.id,
          action: penaltyAction,
          banDuration: penaltyAction === 'BAN' ? penaltyBanDuration : undefined,
          creditPointsDiff: penaltyAction === 'ADJUST_CREDITS' ? creditPointsDiff : undefined,
          reason: penaltyReason.trim() || undefined,
        },
        accessToken
      );
      showToast('success', 'Đã cập nhật trạng thái người dùng thành công.');
      setUserPenaltyTarget(null);
      setPenaltyReason('');
      fetchTopUsers();
      fetchGroupedReports();
    } catch (err: any) {
      showToast('error', err?.message || 'Có lỗi xảy ra khi xử lý.');
    } finally {
      setIsSubmittingPenalty(false);
    }
  };

  if (authLoading || (!user && !authLoading)) {
    return (
      <div className="min-h-screen bg-[var(--surface)] flex flex-col">
        <AppHeader pageName="Admin" />
        <div className="flex-1 flex justify-center items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
        </div>
      </div>
    );
  }

  if (user?.role !== 'ADMIN') {
    return (
      <div className="min-h-screen bg-[var(--surface)] flex flex-col">
        <AppHeader pageName="Admin" />
        <div className="flex-1 flex justify-center items-center text-center p-4">
          <div className="bg-white p-8 rounded-2xl shadow-sm max-w-md border border-gray-200">
            <ShieldAlert className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h1 className="text-xl font-bold text-gray-900">Truy cập bị từ chối</h1>
            <p className="text-sm text-gray-500 mt-2">
              Bạn không có quyền quản trị viên để truy cập trang này.
            </p>
            <Link
              href="/"
              className="mt-6 inline-block px-5 py-2.5 bg-[#1E2A45] text-white text-sm font-semibold rounded-xl hover:bg-[#2B3D5E] transition-colors"
            >
              Về trang chủ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--surface)] flex flex-col">
      <AppHeader pageName="Admin Moderation" />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 duration-200">
          <div
            className={`flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl text-sm font-medium border ${
              toast.type === 'success'
                ? 'bg-emerald-900 text-white border-emerald-700'
                : 'bg-red-900 text-white border-red-700'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <main className="flex-1 container mx-auto px-4 py-8 max-w-7xl">
        {/* Page Title & Stats */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-100 text-red-700 text-xs font-bold font-mono uppercase mb-2 border border-red-200">
                <ShieldAlert size={14} />
                <span>Admin Moderation Dashboard</span>
              </div>
              <h1 className="text-3xl font-extrabold font-lora text-[#1E2A45] tracking-tight">
                Quản trị Báo cáo & Tiêu chuẩn Cộng đồng
              </h1>
              <p className="text-sm text-[var(--text-secondary)] mt-1">
                Duyệt, phân loại và xử phạt các nội dung hoặc tài khoản vi phạm quy tắc LensMath.
              </p>
            </div>

            {/* Quick stats chips */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
              <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-sm text-center">
                <div className="text-xs text-gray-500 font-medium">Tổng báo cáo</div>
                <div className="text-2xl font-bold text-[#1E2A45] mt-0.5">{stats.totalReports}</div>
              </div>
              <div className="bg-amber-50 p-3.5 rounded-xl border border-amber-200 text-center">
                <div className="text-xs text-amber-700 font-medium">Chờ duyệt</div>
                <div className="text-2xl font-bold text-amber-600 mt-0.5">{stats.pending}</div>
              </div>
              <div className="bg-emerald-50 p-3.5 rounded-xl border border-emerald-200 text-center">
                <div className="text-xs text-emerald-700 font-medium">Đồng thuận</div>
                <div className="text-2xl font-bold text-emerald-600 mt-0.5">{stats.resolved}</div>
              </div>
              <div className="bg-gray-100 p-3.5 rounded-xl border border-gray-200 text-center">
                <div className="text-xs text-gray-600 font-medium">Bác bỏ</div>
                <div className="text-2xl font-bold text-gray-700 mt-0.5">{stats.dismissed}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-gray-200 mb-6 gap-2">
          <button
            onClick={() => setActiveTab('queue')}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-bold border-b-2 transition-all ${
              activeTab === 'queue'
                ? 'border-red-600 text-red-600'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <Layers size={16} />
            <span>Danh sách Báo cáo theo Chủ thể</span>
            {stats.pending > 0 && (
              <span className="ml-1.5 px-2 py-0.5 rounded-full bg-amber-500 text-white text-[11px] font-bold">
                {stats.pending}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('leaderboard')}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-bold border-b-2 transition-all ${
              activeTab === 'leaderboard'
                ? 'border-red-600 text-red-600'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <Award size={16} />
            <span>Bảng xếp hạng User bị Report nhiều nhất</span>
            {topUsers.length > 0 && (
              <span className="ml-1.5 px-2 py-0.5 rounded-full bg-gray-200 text-gray-700 text-[11px] font-bold">
                {topUsers.length}
              </span>
            )}
          </button>
        </div>

        {/* ─── TAB 1: MODERATION QUEUE ─── */}
        {activeTab === 'queue' && (
          <div className="space-y-6">
            {/* Filter Bar */}
            <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
              {/* Status Filter */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-gray-400 uppercase mr-1">Trạng thái:</span>
                {[
                  { key: 'ALL', label: 'Tất cả' },
                  { key: 'PENDING', label: 'Chưa duyệt' },
                  { key: 'RESOLVED', label: 'Duyệt đồng thuận' },
                  { key: 'DISMISSED', label: 'Không đồng thuận' },
                ].map((st) => (
                  <button
                    key={st.key}
                    onClick={() => setFilterStatus(st.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      filterStatus === st.key
                        ? 'bg-[#1E2A45] text-white shadow-sm'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              {/* Type Filter & Search */}
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl w-full sm:w-auto">
                  {[
                    { key: 'all', label: 'Tất cả loại' },
                    { key: 'post', label: 'Bài viết' },
                    { key: 'comment', label: 'Bình luận' },
                    { key: 'user', label: 'User' },
                  ].map((t) => (
                    <button
                      key={t.key}
                      onClick={() => setFilterType(t.key)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors ${
                        filterType === t.key
                          ? 'bg-white text-gray-900 shadow-sm font-semibold'
                          : 'text-gray-500 hover:text-gray-900'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm theo tiêu đề, tác giả..."
                    className="w-full pl-9 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#E8B84B]"
                  />
                </div>
              </div>
            </div>

            {/* List of Grouped Entities */}
            {loading ? (
              <div className="py-16 text-center">
                <Loader2 className="w-10 h-10 animate-spin text-red-600 mx-auto mb-3" />
                <p className="text-sm text-gray-500">Đang tải danh sách báo cáo...</p>
              </div>
            ) : groups.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
                <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-gray-800">Không có báo cáo nào</h3>
                <p className="text-xs text-gray-500 mt-1">
                  Hiện không tìm thấy báo cáo nào phù hợp với bộ lọc đã chọn.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {groups.map((group) => {
                  const cardKey = `${group.targetType}_${group.targetId}`;
                  const isExpanded = expandedCards[cardKey] ?? true;

                  return (
                    <div
                      key={cardKey}
                      className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden transition-all hover:shadow-md"
                    >
                      {/* ─── 1. TARGET ENTITY INFO (Hiện thông tin chủ thể trước) ─── */}
                      <div className="p-5 bg-gray-50/80 border-b border-gray-200 flex flex-col md:flex-row md:items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          {/* Type & Status Bar */}
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                            {/* Entity Type Badge */}
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                                group.targetType === 'post'
                                  ? 'bg-blue-100 text-blue-800 border border-blue-200'
                                  : group.targetType === 'comment'
                                  ? 'bg-purple-100 text-purple-800 border border-purple-200'
                                  : 'bg-rose-100 text-rose-800 border border-rose-200'
                              }`}
                            >
                              {group.targetType === 'post' && <FileText size={12} />}
                              {group.targetType === 'comment' && <MessageSquare size={12} />}
                              {group.targetType === 'user' && <User size={12} />}
                              <span>
                                {group.targetType === 'post'
                                  ? 'Bài viết'
                                  : group.targetType === 'comment'
                                  ? 'Bình luận'
                                  : 'Tài khoản người dùng'}
                              </span>
                            </span>

                            {/* Overall Status Badge */}
                            {group.overallStatus === 'PENDING' && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                <Clock size={12} />
                                <span>Chưa duyệt ({group.pendingCount})</span>
                              </span>
                            )}
                            {group.overallStatus === 'RESOLVED' && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                <CheckCircle size={12} />
                                <span>Duyệt đồng thuận (Có vi phạm)</span>
                              </span>
                            )}
                            {group.overallStatus === 'DISMISSED' && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-gray-100 text-gray-700 border border-gray-300">
                                <XCircle size={12} />
                                <span>Duyệt không đồng thuận (Bác bỏ)</span>
                              </span>
                            )}

                            {/* Report count chip */}
                            <span className="text-xs font-mono font-bold text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full">
                              {group.totalReports} lượt báo cáo
                            </span>
                          </div>

                          {/* Entity Content Preview */}
                          {group.targetType === 'post' && (
                            <div className="space-y-1.5 mt-2">
                              <div className="flex items-center gap-2">
                                <h3 className="text-base font-bold text-[#1E2A45]">
                                  {group.targetEntity?.title || '[Bài viết đã bị xóa]'}
                                </h3>
                                {group.targetEntity?.slug && (
                                  <Link
                                    href={`/blog/${group.targetEntity.slug}`}
                                    target="_blank"
                                    className="text-blue-600 hover:text-blue-800 p-1"
                                    title="Mở bài viết trong tab mới"
                                  >
                                    <ExternalLink size={14} />
                                  </Link>
                                )}
                              </div>
                              {group.targetEntity?.content && (
                                <p className="text-xs text-gray-600 line-clamp-2 italic bg-white p-2.5 rounded-lg border border-gray-200">
                                  "{group.targetEntity.content.slice(0, 180)}..."
                                </p>
                              )}
                              {group.targetEntity?.author && (
                                <div className="flex items-center gap-3 text-xs text-gray-500 pt-1">
                                  <span>
                                    Tác giả:{' '}
                                    <Link
                                      href={`/user/${group.targetEntity.author.username}`}
                                      target="_blank"
                                      className="font-bold text-[#1E2A45] hover:underline"
                                    >
                                      @{group.targetEntity.author.username}
                                    </Link>
                                  </span>
                                  <span>•</span>
                                  <span className="flex items-center gap-1 text-[var(--accent-dark)] font-bold">
                                    <Star size={11} className="fill-current" />
                                    {group.targetEntity.author.creditPoints ?? 0} pts
                                  </span>
                                  {group.targetEntity.author.isBanned && (
                                    <span className="text-red-600 font-bold bg-red-100 px-1.5 py-0.2 rounded text-[10px]">
                                      ĐANG BỊ KHÓA
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          )}

                          {group.targetType === 'comment' && (
                            <div className="space-y-1.5 mt-2">
                              <div className="bg-white p-3 rounded-lg border border-gray-200 text-xs text-gray-800 italic">
                                "{group.targetEntity?.content || '[Bình luận đã bị xóa]'}"
                              </div>
                              <div className="flex items-center gap-3 text-xs text-gray-500 pt-1">
                                {group.targetEntity?.author && (
                                  <span>
                                    Người bình luận:{' '}
                                    <Link
                                      href={`/user/${group.targetEntity.author.username}`}
                                      target="_blank"
                                      className="font-bold text-[#1E2A45] hover:underline"
                                    >
                                      @{group.targetEntity.author.username}
                                    </Link>
                                  </span>
                                )}
                                {group.targetEntity?.post && (
                                  <>
                                    <span>•</span>
                                    <span>
                                      Tại bài viết:{' '}
                                      <Link
                                        href={`/blog/${group.targetEntity.post.slug}`}
                                        target="_blank"
                                        className="text-blue-600 hover:underline font-medium"
                                      >
                                        "{group.targetEntity.post.title}"
                                      </Link>
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          )}

                          {group.targetType === 'user' && (
                            <div className="flex items-center gap-4 mt-2 bg-white p-3 rounded-xl border border-gray-200">
                              <div className="w-12 h-12 rounded-full bg-[#1E2A45] text-white flex items-center justify-center font-bold text-sm overflow-hidden shrink-0">
                                {group.targetEntity?.avatarUrl ? (
                                  <img
                                    src={group.targetEntity.avatarUrl}
                                    alt={group.targetEntity.username}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  (group.targetEntity?.displayName || group.targetEntity?.username || 'U')
                                    .slice(0, 2)
                                    .toUpperCase()
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <Link
                                    href={`/user/${group.targetEntity?.username}`}
                                    target="_blank"
                                    className="font-bold text-sm text-[#1E2A45] hover:underline"
                                  >
                                    {group.targetEntity?.displayName || group.targetEntity?.username}
                                  </Link>
                                  <span className="text-xs text-gray-400 font-mono">
                                    @{group.targetEntity?.username}
                                  </span>
                                  {group.targetEntity?.isBanned && (
                                    <span className="px-1.5 py-0.2 rounded bg-red-100 text-red-700 text-[10px] font-bold border border-red-200">
                                      ĐANG BỊ KHÓA
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-gray-500 mt-0.5 flex items-center gap-3">
                                  <span>Email: {group.targetEntity?.email}</span>
                                  <span>•</span>
                                  <span className="text-[var(--accent-dark)] font-bold">
                                    Credit: {group.targetEntity?.creditPoints}
                                  </span>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Action Buttons for this Target Entity */}
                        <div className="flex flex-col sm:flex-row md:flex-col gap-2 shrink-0">
                          <button
                            onClick={() => {
                              setAgreeModalTarget(group);
                              setBanDuration('none');
                              setDeductCredits(20);
                              setDeleteContent(group.targetType !== 'user');
                              setAgreeAdminNote('');
                            }}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white shadow-sm transition-colors"
                          >
                            <ShieldAlert size={14} />
                            <span>Duyệt vi phạm (Đồng thuận)</span>
                          </button>

                          <button
                            onClick={() => {
                              setDismissModalTarget(group);
                              setDismissAdminNote('');
                            }}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gray-200 hover:bg-gray-300 text-gray-700 transition-colors"
                          >
                            <XCircle size={14} />
                            <span>Bác bỏ (Không vi phạm)</span>
                          </button>
                        </div>
                      </div>

                      {/* ─── 2. REPORTS LIST (Hiện danh sách report bên dưới) ─── */}
                      <div className="p-4 bg-white">
                        <div
                          onClick={() => toggleExpandCard(cardKey)}
                          className="flex items-center justify-between cursor-pointer py-1 text-xs font-bold text-gray-500 hover:text-gray-900 select-none"
                        >
                          <span className="flex items-center gap-1.5">
                            <span>Chi tiết {group.reports.length} lượt báo cáo vi phạm</span>
                          </span>
                          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </div>

                        {isExpanded && (
                          <div className="mt-3 space-y-2.5 pt-2 border-t border-gray-100">
                            {group.reports.map((r: ReportItem, idx: number) => (
                              <div
                                key={r.id || idx}
                                className={`p-3 rounded-xl border text-xs transition-colors ${
                                  r.status === 'PENDING'
                                    ? 'bg-amber-50/50 border-amber-200/80'
                                    : r.status === 'RESOLVED'
                                    ? 'bg-emerald-50/40 border-emerald-200/80'
                                    : 'bg-gray-50 border-gray-200'
                                }`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                                  <div className="flex items-center gap-2">
                                    <span className="font-bold text-gray-800">
                                      @{r.reporter?.username || 'Người dùng ẩn'}
                                    </span>
                                    <span className="text-gray-400">•</span>
                                    <span className="text-gray-500 font-mono text-[11px]">
                                      {timeAgo(r.createdAt)}
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    {/* Reason Tag */}
                                    <span className="px-2 py-0.5 rounded-md bg-red-100 text-red-700 font-semibold text-[11px]">
                                      {r.reason}
                                    </span>
                                    {/* Status chip */}
                                    <span
                                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                        r.status === 'PENDING'
                                          ? 'bg-amber-100 text-amber-800'
                                          : r.status === 'RESOLVED'
                                          ? 'bg-emerald-100 text-emerald-800'
                                          : 'bg-gray-200 text-gray-700'
                                      }`}
                                    >
                                      {r.status === 'PENDING'
                                        ? 'Chờ duyệt'
                                        : r.status === 'RESOLVED'
                                        ? 'Đã duyệt vi phạm'
                                        : 'Đã bác bỏ'}
                                    </span>
                                  </div>
                                </div>

                                {r.details && (
                                  <p className="text-gray-700 mt-1 whitespace-pre-line leading-relaxed bg-white/70 p-2 rounded-lg border border-gray-200/50">
                                    <span className="font-semibold text-gray-500">Trình bày: </span>
                                    {r.details}
                                  </p>
                                )}

                                {r.adminNote && (
                                  <p className="text-blue-700 mt-1.5 text-[11px] bg-blue-50/80 p-1.5 rounded border border-blue-200">
                                    <span className="font-bold">Ghi chú Admin: </span>
                                    {r.adminNote}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ─── TAB 2: TOP REPORTED USERS LEADERBOARD ─── */}
        {activeTab === 'leaderboard' && (
          <div className="space-y-6">
            <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#1E2A45] flex items-center gap-2">
                  <Award className="w-5 h-5 text-[var(--accent-dark)]" />
                  <span>Bảng thống kê người dùng bị báo cáo nhiều nhất</span>
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Xếp hạng theo tổng số lượt báo cáo (bao gồm tài khoản, bài viết và bình luận).
                </p>
              </div>

              <button
                onClick={fetchTopUsers}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors"
              >
                Làm mới
              </button>
            </div>

            {loadingUsers ? (
              <div className="py-16 text-center">
                <Loader2 className="w-10 h-10 animate-spin text-red-600 mx-auto mb-3" />
                <p className="text-sm text-gray-500">Đang tính toán thống kê...</p>
              </div>
            ) : topUsers.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
                <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-gray-800">Không có người dùng nào bị báo cáo</h3>
                <p className="text-xs text-gray-500 mt-1">Cộng đồng LensMath đang hoạt động rất tốt!</p>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#1E2A45] text-white uppercase text-[10px] tracking-wider">
                      <tr>
                        <th className="py-3.5 px-4 font-bold">Hạng</th>
                        <th className="py-3.5 px-4 font-bold">Người dùng</th>
                        <th className="py-3.5 px-4 font-bold text-center">Tổng Report</th>
                        <th className="py-3.5 px-4 font-bold text-center">Đã xử phạt</th>
                        <th className="py-3.5 px-4 font-bold text-center">Chờ duyệt</th>
                        <th className="py-3.5 px-4 font-bold text-center">Credit Points</th>
                        <th className="py-3.5 px-4 font-bold text-center">Trạng thái</th>
                        <th className="py-3.5 px-4 font-bold text-right">Hành động</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-gray-700">
                      {topUsers.map((u, idx) => (
                        <tr key={u.id} className="hover:bg-gray-50/80 transition-colors">
                          <td className="py-4 px-4 font-bold font-mono text-center w-12">
                            {idx === 0 ? (
                              <span className="w-6 h-6 rounded-full bg-amber-400 text-white font-extrabold flex items-center justify-center mx-auto text-xs shadow-sm">
                                1
                              </span>
                            ) : idx === 1 ? (
                              <span className="w-6 h-6 rounded-full bg-gray-300 text-gray-800 font-extrabold flex items-center justify-center mx-auto text-xs">
                                2
                              </span>
                            ) : idx === 2 ? (
                              <span className="w-6 h-6 rounded-full bg-amber-700/80 text-white font-extrabold flex items-center justify-center mx-auto text-xs">
                                3
                              </span>
                            ) : (
                              <span className="text-gray-400">#{idx + 1}</span>
                            )}
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-[#1E2A45] text-white flex items-center justify-center font-bold text-xs overflow-hidden shrink-0">
                                {u.avatarUrl ? (
                                  <img src={u.avatarUrl} alt={u.username} className="w-full h-full object-cover" />
                                ) : (
                                  (u.displayName || u.username).slice(0, 2).toUpperCase()
                                )}
                              </div>
                              <div>
                                <Link
                                  href={`/user/${u.username}`}
                                  target="_blank"
                                  className="font-bold text-[#1E2A45] hover:underline"
                                >
                                  {u.displayName || u.username}
                                </Link>
                                <div className="text-[11px] text-gray-400 font-mono">@{u.username}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-4 text-center">
                            <span className="inline-flex px-2.5 py-1 rounded-full font-bold font-mono bg-red-100 text-red-700 text-xs">
                              {u.totalReports}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-center font-bold text-emerald-700">
                            {u.resolvedReports}
                          </td>
                          <td className="py-4 px-4 text-center font-bold text-amber-600">
                            {u.pendingReports}
                          </td>
                          <td className="py-4 px-4 text-center">
                            <span className="font-bold text-[var(--accent-dark)] flex items-center justify-center gap-1">
                              <Star size={12} className="fill-current" />
                              {u.creditPoints}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-center">
                            {u.isBanned ? (
                              <span className="inline-flex px-2 py-0.5 rounded bg-red-100 text-red-700 font-bold text-[10px] border border-red-200">
                                Bị khóa {u.bannedUntil ? `đến ${new Date(u.bannedUntil).toLocaleDateString('vi-VN')}` : 'Vĩnh viễn'}
                              </span>
                            ) : (
                              <span className="inline-flex px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 font-bold text-[10px] border border-emerald-200">
                                Hoạt động
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => {
                                  setUserPenaltyTarget(u);
                                  setPenaltyAction(u.isBanned ? 'UNBAN' : 'BAN');
                                  setPenaltyBanDuration('3d');
                                  setCreditPointsDiff(-20);
                                  setPenaltyReason('');
                                }}
                                className="px-2.5 py-1.5 rounded-lg border text-xs font-semibold bg-gray-50 hover:bg-gray-100 text-gray-700 transition-colors"
                              >
                                {u.isBanned ? 'Mở khóa' : 'Kỷ luật'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* ─── MODAL 1: DUYỆT ĐỒNG THUẬN (CONFIRM VIOLATION & PENALTIES) ─── */}
      {agreeModalTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-gray-100">
            <div className="bg-red-600 px-6 py-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-5 h-5" />
                <h3 className="text-base font-bold font-lora">
                  Xác nhận vi phạm & Áp dụng hình phạt
                </h3>
              </div>
              <button
                onClick={() => setAgreeModalTarget(null)}
                className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800">
                <p className="font-bold">
                  Chủ thể: {agreeModalTarget.targetType === 'post' ? 'Bài viết' : agreeModalTarget.targetType === 'comment' ? 'Bình luận' : 'Tài khoản người dùng'}
                </p>
                <p className="mt-1 text-gray-600">
                  {agreeModalTarget.targetType === 'post'
                    ? `Tiêu đề: "${agreeModalTarget.targetEntity?.title}"`
                    : agreeModalTarget.targetType === 'comment'
                    ? `Nội dung: "${agreeModalTarget.targetEntity?.content?.slice(0, 80)}..."`
                    : `Tài khoản: @${agreeModalTarget.targetEntity?.username}`}
                </p>
              </div>

              {/* 1. Mức phạt Ban */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Khóa tài khoản (Ban)
                </label>
                <select
                  value={banDuration}
                  onChange={(e) => setBanDuration(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  <option value="none">Không khóa tài khoản</option>
                  <option value="1d">Tạm khóa 1 ngày</option>
                  <option value="3d">Tạm khóa 3 ngày</option>
                  <option value="7d">Tạm khóa 7 ngày</option>
                  <option value="10d">Tạm khóa 10 ngày</option>
                  <option value="30d">Tạm khóa 1 tháng (30 ngày)</option>
                  <option value="permanent">Khóa vĩnh viễn (Permanent Ban)</option>
                </select>
              </div>

              {/* 2. Trừ Credit Points */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Trừ điểm uy tín (Credit Points)
                </label>
                <div className="grid grid-cols-5 gap-2 mb-2">
                  {[0, 10, 20, 50, 100].map((pts) => (
                    <button
                      key={pts}
                      type="button"
                      onClick={() => setDeductCredits(pts)}
                      className={`py-1.5 text-xs font-bold rounded-lg border transition-colors ${
                        deductCredits === pts
                          ? 'bg-amber-500 text-white border-amber-600'
                          : 'bg-gray-50 text-gray-700 border-gray-300 hover:bg-gray-100'
                      }`}
                    >
                      {pts === 0 ? '0' : `-${pts}`}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min="0"
                  max="1000"
                  value={deductCredits}
                  onChange={(e) => setDeductCredits(Math.max(0, parseInt(e.target.value) || 0))}
                  placeholder="Hoặc nhập số điểm cần trừ..."
                  className="w-full px-3.5 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>

              {/* 3. Tùy chọn xóa chủ thể */}
              {agreeModalTarget.targetType !== 'user' && (
                <div className="flex items-center gap-2.5 pt-1">
                  <input
                    type="checkbox"
                    id="deleteContentCheckbox"
                    checked={deleteContent}
                    onChange={(e) => setDeleteContent(e.target.checked)}
                    className="w-4 h-4 text-red-600 rounded focus:ring-red-500"
                  />
                  <label htmlFor="deleteContentCheckbox" className="text-xs font-semibold text-gray-800 cursor-pointer">
                    Xóa bỏ {agreeModalTarget.targetType === 'post' ? 'bài viết' : 'bình luận'} này khỏi hệ thống
                  </label>
                </div>
              )}

              {/* 4. Ghi chú và lý do */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Lý do & Ghi chú xử lý (Gửi thông báo tới tác giả và người report)
                </label>
                <textarea
                  value={agreeAdminNote}
                  onChange={(e) => setAgreeAdminNote(e.target.value)}
                  rows={3}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
                  placeholder="Nêu rõ lý do vi phạm để gửi thông báo giải thích minh bạch..."
                ></textarea>
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setAgreeModalTarget(null)}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold text-xs transition-colors"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAgree}
                  disabled={isSubmittingAgree}
                  className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white rounded-xl font-semibold text-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isSubmittingAgree ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle size={14} />}
                  <span>Xác nhận xử phạt</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── MODAL 2: DUYỆT KHÔNG ĐỒNG THUẬN (DISMISS REPORT) ─── */}
      {dismissModalTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-gray-100">
            <div className="bg-[#1E2A45] px-6 py-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-2.5">
                <XCircle className="w-5 h-5 text-gray-300" />
                <h3 className="text-base font-bold font-lora">
                  Bác bỏ báo cáo (Không đồng thuận vi phạm)
                </h3>
              </div>
              <button
                onClick={() => setDismissModalTarget(null)}
                className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-gray-600 leading-relaxed">
                Khi bác bỏ báo cáo, chủ thể này sẽ được giữ nguyên (không gỡ bỏ) và hệ thống sẽ gửi thông báo giải thích kết quả xử lý đến tất cả người dùng đã gửi report.
              </p>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Lý do bác bỏ (Thông báo gửi tới người report)
                </label>
                <textarea
                  value={dismissAdminNote}
                  onChange={(e) => setDismissAdminNote(e.target.value)}
                  rows={3}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#1E2A45] resize-none"
                  placeholder="VD: Nội dung đã được kiểm duyệt và nằm trong giới hạn thảo luận học thuật, không vi phạm quy tắc..."
                ></textarea>
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setDismissModalTarget(null)}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold text-xs transition-colors"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDismiss}
                  disabled={isSubmittingDismiss}
                  className="flex-1 py-2.5 bg-[#1E2A45] hover:bg-[#2B3D5E] text-white rounded-xl font-semibold text-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isSubmittingDismiss ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle size={14} />}
                  <span>Xác nhận bác bỏ</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── MODAL 3: DIRECT USER PENALTY / UNBAN ─── */}
      {userPenaltyTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-gray-100">
            <div className="bg-[#1E2A45] px-6 py-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-2.5">
                <User className="w-5 h-5 text-[#E8B84B]" />
                <h3 className="text-base font-bold font-lora">
                  Quản lý kỷ luật: @{userPenaltyTarget.username}
                </h3>
              </div>
              <button
                onClick={() => setUserPenaltyTarget(null)}
                className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex gap-2 p-1 bg-gray-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setPenaltyAction('BAN')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-colors ${
                    penaltyAction === 'BAN' ? 'bg-red-600 text-white shadow-sm' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Khóa tài khoản
                </button>
                <button
                  type="button"
                  onClick={() => setPenaltyAction('UNBAN')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-colors ${
                    penaltyAction === 'UNBAN' ? 'bg-emerald-600 text-white shadow-sm' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Mở khóa
                </button>
                <button
                  type="button"
                  onClick={() => setPenaltyAction('ADJUST_CREDITS')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-colors ${
                    penaltyAction === 'ADJUST_CREDITS' ? 'bg-amber-500 text-white shadow-sm' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Điểm Credit
                </button>
              </div>

              {penaltyAction === 'BAN' && (
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Thời hạn khóa
                  </label>
                  <select
                    value={penaltyBanDuration}
                    onChange={(e) => setPenaltyBanDuration(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    <option value="1d">1 ngày</option>
                    <option value="3d">3 ngày</option>
                    <option value="7d">7 ngày</option>
                    <option value="10d">10 ngày</option>
                    <option value="30d">1 tháng (30 ngày)</option>
                    <option value="permanent">Vĩnh viễn</option>
                  </select>
                </div>
              )}

              {penaltyAction === 'ADJUST_CREDITS' && (
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Số điểm điều chỉnh (Điểm âm để trừ, dương để cộng)
                  </label>
                  <input
                    type="number"
                    value={creditPointsDiff}
                    onChange={(e) => setCreditPointsDiff(parseInt(e.target.value) || 0)}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <p className="text-[11px] text-gray-500 mt-1">
                    Điểm hiện tại: <span className="font-bold">{userPenaltyTarget.creditPoints}</span>
                  </p>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Lý do thông báo tới người dùng
                </label>
                <textarea
                  value={penaltyReason}
                  onChange={(e) => setPenaltyReason(e.target.value)}
                  rows={2}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#1E2A45] resize-none"
                  placeholder="Lý do..."
                ></textarea>
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setUserPenaltyTarget(null)}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold text-xs transition-colors"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  onClick={handleConfirmUserPenalty}
                  disabled={isSubmittingPenalty}
                  className="flex-1 py-2.5 bg-[#1E2A45] hover:bg-[#2B3D5E] text-white rounded-xl font-semibold text-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isSubmittingPenalty ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle size={14} />}
                  <span>Áp dụng</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <AppFooter />
    </div>
  );
}
