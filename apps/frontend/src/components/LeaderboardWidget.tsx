'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usersApi, LeaderboardUser } from '@/lib/api';
import { CreditBadge } from '@/lib/badges';
import { Trophy, Medal, Sparkles, Loader2, User as UserIcon, ArrowRight } from 'lucide-react';

interface LeaderboardWidgetProps {
  className?: string;
  limit?: number;
  showViewAll?: boolean;
}

export function LeaderboardWidget({ className = '', limit = 10, showViewAll = false }: LeaderboardWidgetProps) {
  const [users, setUsers] = useState<LeaderboardUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const data = await usersApi.getLeaderboard();
        setUsers(data.slice(0, limit));
      } catch {
        // Fallback gracefully on network error
        setUsers([]);
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, [limit]);

  const getRankBadge = (index: number) => {
    switch (index) {
      case 0:
        return (
          <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-amber-400 to-yellow-200 text-amber-950 font-extrabold text-xs flex items-center justify-center shadow-md shrink-0 ring-2 ring-amber-300/60">
            🥇
          </div>
        );
      case 1:
        return (
          <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-slate-300 to-gray-100 text-slate-800 font-extrabold text-xs flex items-center justify-center shadow-sm shrink-0 ring-2 ring-slate-300/60">
            🥈
          </div>
        );
      case 2:
        return (
          <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-amber-700 to-orange-400 text-amber-950 font-extrabold text-xs flex items-center justify-center shadow-sm shrink-0 ring-2 ring-amber-600/40">
            🥉
          </div>
        );
      default:
        return (
          <div className="w-6 h-6 rounded-full bg-slate-100 text-slate-500 font-bold text-xs flex items-center justify-center shrink-0 border border-slate-200">
            {index + 1}
          </div>
        );
    }
  };

  return (
    <div className={`bg-white border border-[#E2E4EA] rounded-2xl shadow-sm overflow-hidden flex flex-col ${className}`}>
      {/* Header */}
      <div className="px-5 py-4 bg-gradient-to-r from-[#1E2A45] via-[#243356] to-[#1E2A45] text-white flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-[#E8B84B]/20 border border-[#E8B84B]/30 flex items-center justify-center text-[#E8B84B]">
            <Trophy size={16} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5 leading-tight">
              Bảng Xếp Hạng <Sparkles size={12} className="text-[#E8B84B] animate-pulse" />
            </h3>
            <p className="text-[10px] text-white/50">Thành viên có điểm credit &gt; 0</p>
          </div>
        </div>
      </div>

      {/* Body List */}
      <div className="p-3 flex-1 flex flex-col divide-y divide-gray-100">
        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center text-gray-400 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-[#E8B84B]" />
            <span className="text-xs">Đang tải xếp hạng...</span>
          </div>
        ) : users.length === 0 ? (
          <div className="py-10 px-4 text-center text-gray-400 flex flex-col items-center gap-2">
            <Medal className="w-8 h-8 opacity-30 text-[#E8B84B]" />
            <p className="text-xs text-gray-500">Chưa có người dùng nào đạt điểm credit &gt; 0.</p>
            <p className="text-[11px] text-gray-400">Hãy là người đầu tiên đóng góp bài viết và trả lời để tích luỹ credit!</p>
          </div>
        ) : (
          users.map((u, idx) => (
            <Link
              key={u.id}
              href={`/user/${u.username}`}
              className={`flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-all duration-200 group ${
                idx === 0 ? 'bg-amber-50/40 hover:bg-amber-50/80 border border-amber-200/50' : ''
              }`}
            >
              {/* Rank */}
              {getRankBadge(idx)}

              {/* Avatar */}
              <div className="w-9 h-9 rounded-full bg-[#E8B84B]/15 border border-[#E8B84B]/30 text-[#E8B84B] flex items-center justify-center font-bold text-xs overflow-hidden shrink-0 group-hover:scale-105 transition-transform">
                {u.avatarUrl ? (
                  <img src={u.avatarUrl} alt={u.displayName || u.username} className="w-full h-full object-cover" />
                ) : (
                  (u.displayName || u.username).substring(0, 2).toUpperCase()
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-[#1E2A45] group-hover:text-[#E8B84B] transition-colors truncate">
                    {u.displayName || u.username}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <CreditBadge creditPoints={u.creditPoints} size="xs" />
                </div>
              </div>

              {/* Points */}
              <div className="text-right shrink-0 flex flex-col items-end">
                <span className="text-xs font-extrabold text-[#1E2A45] font-mono group-hover:text-[#E8B84B] transition-colors">
                  {u.creditPoints.toLocaleString('vi-VN')}
                </span>
                <span className="text-[9px] font-semibold text-[#E8B84B] uppercase tracking-wider">
                  credit
                </span>
              </div>
            </Link>
          ))
        )}
      </div>

      {/* Footer Info */}
      <div className="px-4 py-2.5 bg-[#FAF9F6] border-t border-[#E2E4EA] text-[11px] text-gray-500 flex items-center justify-between">
        <span>✨ Viết bài &amp; Vote để tăng credit</span>
        <Link href="/blog" className="text-[#E8B84B] hover:underline font-semibold flex items-center gap-1 text-[11px]">
          Khám phá <ArrowRight size={10} />
        </Link>
      </div>
    </div>
  );
}
