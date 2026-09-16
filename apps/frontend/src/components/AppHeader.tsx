'use client';

import React, { Suspense, useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { notificationsApi, AppNotification } from '@/lib/api';
import {
  PenSquare,
  LogOut,
  LogIn,
  UserPlus,
  FileEdit,
  ShieldAlert,
  Bell,
  CheckCheck,
  Info,
  AlertTriangle,
  Award,
  MessageSquare,
  MessageCircle,
  ThumbsUp,
  Eye,
  Sparkles,
  ExternalLink,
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

function NotificationBell() {
  const router = useRouter();
  const { user, accessToken } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchNotifs = async () => {
    if (!accessToken) return;
    try {
      const res = await notificationsApi.list(accessToken);
      setNotifications(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 30000); // 30s poll
    return () => clearInterval(interval);
  }, [accessToken]);

  // Click outside to close
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAsRead = async (id: string) => {
    if (!accessToken) return;
    try {
      await notificationsApi.markAsRead(id, accessToken);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  };

  const handleMarkAllAsRead = async () => {
    if (!accessToken || unreadCount === 0) return;
    try {
      await notificationsApi.markAllAsRead(accessToken);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const handleNotificationClick = async (n: AppNotification) => {
    if (!n.isRead) {
      await handleMarkAsRead(n.id);
    }
    setIsOpen(false);
    if (n.entityId) {
      router.push(`/blog/${n.entityId}`);
    }
  };

  const getNotifIcon = (type: string) => {
    if (type.includes('PENALTY') || type.includes('BANNED')) {
      return (
        <div className="w-7 h-7 rounded-lg bg-red-100 text-red-600 flex items-center justify-center shrink-0 mt-0.5">
          <AlertTriangle size={14} />
        </div>
      );
    }
    if (type.includes('RESOLVED')) {
      return (
        <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
          <ShieldAlert size={14} />
        </div>
      );
    }
    if (type === 'NEW_COMMENT') {
      return (
        <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
          <MessageSquare size={14} />
        </div>
      );
    }
    if (type === 'REPLY_COMMENT') {
      return (
        <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
          <MessageCircle size={14} />
        </div>
      );
    }
    if (type === 'VOTE_COMMENT') {
      return (
        <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center shrink-0 mt-0.5">
          <ThumbsUp size={14} />
        </div>
      );
    }
    if (type === 'POST_VIEWS_MILESTONE') {
      return (
        <div className="w-7 h-7 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center shrink-0 mt-0.5">
          <Eye size={14} />
        </div>
      );
    }
    if (type.includes('BADGE') || type.includes('CREDIT')) {
      return (
        <div className="w-7 h-7 rounded-lg bg-yellow-100 text-yellow-700 flex items-center justify-center shrink-0 mt-0.5">
          <Award size={14} />
        </div>
      );
    }
    return (
      <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 mt-0.5">
        <Info size={14} />
      </div>
    );
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) fetchNotifs();
        }}
        className="relative p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
        title="Thông báo"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-[18px] h-[18px] flex items-center justify-center text-[10px] font-bold text-white bg-red-500 rounded-full px-1 shadow-sm animate-pulse">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-gray-200 text-gray-800 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="px-4 py-3 bg-[#1E2A45] text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell size={16} className="text-[#E8B84B]" />
              <span className="font-bold text-sm">Thông báo</span>
              {unreadCount > 0 && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 font-mono">
                  {unreadCount} mới
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                className="text-[11px] text-white/70 hover:text-white flex items-center gap-1 hover:underline transition-colors cursor-pointer"
              >
                <CheckCheck size={13} />
                Đọc tất cả
              </button>
            )}
          </div>

          <div className="max-h-[380px] overflow-y-auto divide-y divide-gray-100">
            {notifications.length === 0 ? (
              <div className="py-8 text-center text-sm text-gray-400">
                <Bell className="w-8 h-8 mx-auto text-gray-300 mb-2" />
                Bạn không có thông báo nào.
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => handleNotificationClick(n)}
                  className={`p-3.5 flex items-start gap-3 transition-colors cursor-pointer group ${
                    n.isRead ? 'bg-white hover:bg-gray-50' : 'bg-blue-50/50 hover:bg-blue-50'
                  }`}
                >
                  {getNotifIcon(n.type)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <p className={`text-xs font-bold leading-snug group-hover:text-[#E8B84B] transition-colors ${n.isRead ? 'text-gray-800' : 'text-[#1E2A45]'}`}>
                        {n.title}
                      </p>
                      <span className="text-[10px] text-gray-400 font-mono shrink-0">
                        {timeAgo(n.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 mt-1 leading-relaxed whitespace-pre-wrap break-words">
                      {n.message}
                    </p>
                    {n.entityId && (
                      <span className="inline-flex items-center gap-1 mt-1.5 text-[11px] font-semibold text-[#E8B84B] group-hover:underline">
                        Xem bài viết <ExternalLink size={10} />
                      </span>
                    )}
                  </div>
                  {!n.isRead && (
                    <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0 mt-1.5" />
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function MyPostsButton() {
  const pathname = usePathname();
  const isActive = pathname === '/my-posts';

  return (
    <Link
      href="/my-posts"
      className={`flex items-center gap-1.5 mr-2 px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors ${
        isActive
          ? 'border-[#E8B84B] bg-[#E8B84B]/20 text-[#E8B84B]'
          : 'border-white/20 text-white/90 hover:text-white hover:bg-white/10'
      }`}
      title="Xem và quản lý bài viết của bạn"
    >
      <FileEdit size={13} />
      <span className="hidden sm:inline">Bài viết của tôi</span>
    </Link>
  );
}

interface AppHeaderProps {
  /** Optional page badge label shown next to the logo (e.g. "Trang chủ", "Blog") */
  pageName?: string;
  /** When true, hides the "+ Bài viết mới" button (used on Editor page) */
  hideNewPostButton?: boolean;
  /** Additional content to render below the main bar (stacked header, e.g. editor sub-bar) */
  subBar?: React.ReactNode;
}

export function AppHeader({ pageName, hideNewPostButton = false, subBar }: AppHeaderProps) {
  const { user, logout, isLoading } = useAuth();
  const pathname = usePathname();

  const isActive = (href: string) => pathname === href;
  const isAdmin = user?.role === 'ADMIN';

  return (
    <header className="sticky top-0 z-40 flex flex-col w-full shadow-md">
      {/* ─── Main bar ─── */}
      <div className="h-16 bg-[#1E2A45] text-white px-6 flex items-center justify-between border-b border-[#141D30]">

        {/* ── LEFT ── */}
        <div className="flex items-center gap-3 min-w-0">
          {/* Logo */}
          <Link
            href="/"
            className="text-xl font-extrabold tracking-tight text-white flex items-center gap-0.5 shrink-0"
          >
            Lens<span className="text-[#E8B84B]">Math</span>
          </Link>

          {/* Page badge */}
          {pageName && (
            <span className="hidden sm:inline text-[10px] px-2.5 py-0.5 rounded-full bg-white/10 text-[#E8B84B] font-mono font-semibold border border-white/10 shrink-0">
              {pageName}
            </span>
          )}

          {/* Separator */}
          <span className="h-4 w-px bg-white/20 hidden sm:block shrink-0" />

          {/* Nav links */}
          <nav className="hidden sm:flex items-center gap-1">
            <Link
              href="/"
              className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                isActive('/') ? 'text-[#E8B84B]' : 'text-white/80 hover:text-white hover:bg-white/8'
              }`}
            >
              Home
            </Link>
            <Link
              href="/blog"
              className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                isActive('/blog') || pathname.startsWith('/blog/')
                  ? 'text-[#E8B84B]'
                  : 'text-white/80 hover:text-white hover:bg-white/8'
              }`}
            >
              Blog
            </Link>
            <Link
              href="/about"
              className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                isActive('/about')
                  ? 'text-[#E8B84B]'
                  : 'text-white/80 hover:text-white hover:bg-white/8'
              }`}
            >
              About Us
            </Link>

            {/* Admin dedicated Reports Tab */}
            {isAdmin && (
              <Link
                href="/admin/reports"
                className={`flex items-center gap-1.5 px-3 py-1 text-sm font-bold rounded-md transition-colors ${
                  isActive('/admin/reports') || pathname.startsWith('/admin')
                    ? 'text-red-400 bg-red-500/20 border border-red-500/40'
                    : 'text-red-300 hover:text-white hover:bg-red-500/15'
                }`}
                title="Trang quản trị báo cáo vi phạm"
              >
                <ShieldAlert size={15} />
                <span>Báo cáo</span>
              </Link>
            )}
          </nav>
        </div>

        {/* ── RIGHT ── */}
        <div className="flex items-center gap-2 shrink-0">
          {isLoading ? (
            <span className="text-xs text-white/50 font-mono animate-pulse">Đang tải...</span>
          ) : user ? (
            <>
              {/* Notification Bell */}
              <NotificationBell />

              {/* My posts button */}
              <Suspense fallback={null}>
                <MyPostsButton />
              </Suspense>

              {/* New post button */}
              {!hideNewPostButton && (
                <Link
                  href="/editor"
                  className="flex items-center gap-1.5 mr-2 px-3.5 py-1.5 text-xs font-bold rounded-md bg-[#E8B84B] hover:bg-[#F0CC70] text-[#1A1E2C] transition-colors shadow-sm"
                >
                  <span className="hidden sm:inline">+ Bài viết mới</span>
                  <span className="sm:hidden">+</span>
                  <PenSquare size={13} />
                </Link>
              )}

              {/* Avatar + info — links to /profile */}
              <Link
                href="/profile"
                className="hidden md:flex items-center gap-2 mr-1 group rounded-md px-1.5 py-1 hover:bg-white/10 transition-colors"
                title="Trang cá nhân"
              >
                <div className="w-7 h-7 rounded-full bg-[#E8B84B]/20 border border-[#E8B84B]/40 text-[#E8B84B] flex items-center justify-center font-bold text-xs overflow-hidden shrink-0 group-hover:border-[#E8B84B]/80 transition-colors">
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.displayName || user.username} className="w-full h-full object-cover" />
                  ) : (
                    (user.displayName || user.username).substring(0, 2).toUpperCase()
                  )}
                </div>
                <div className="text-right leading-tight">
                  <div className="text-xs font-semibold text-white group-hover:text-[#E8B84B] transition-colors flex items-center gap-1">
                    <span>{user.displayName || user.username}</span>
                    {isAdmin && (
                      <span className="text-[9px] px-1 py-0.2 rounded bg-red-500/30 text-red-300 font-bold border border-red-500/40">ADMIN</span>
                    )}
                  </div>
                  <div className="text-[10px] text-[#E8B84B] font-mono">@{user.username}</div>
                </div>
              </Link>

              {/* Logout */}
              <button
                onClick={logout}
                title="Đăng xuất"
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-white/20 text-white hover:bg-white/10 transition-colors"
              >
                <LogOut size={13} />
                <span className="hidden sm:inline">Đăng xuất</span>
              </button>
            </>
          ) : (
            <>
              <span className="hidden sm:inline text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono">
                Guest
              </span>
              <Link
                href="/auth/login"
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-white/20 text-white hover:bg-white/10 transition-colors"
              >
                <LogIn size={13} />
                <span className="hidden sm:inline">Đăng nhập</span>
              </Link>
              <Link
                href="/auth/register"
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-md bg-[#E8B84B] hover:bg-[#F0CC70] text-[#1A1E2C] transition-colors"
              >
                <UserPlus size={13} />
                <span className="hidden sm:inline">Đăng ký</span>
              </Link>
            </>
          )}
        </div>
      </div>

      {/* ─── Optional sub-bar (e.g. editor toolbar) ─── */}
      {subBar && subBar}
    </header>
  );
}
