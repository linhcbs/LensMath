'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { notificationsApi, AppNotification } from '@/lib/api';
import {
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

export function NotificationBell() {
  const router = useRouter();
  const { accessToken } = useAuth();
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
