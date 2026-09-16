'use client';

import React from 'react';

export interface BadgeTier {
  id: string;
  name: string;
  emoji: string;
  minPoints: number;
  maxPoints: number;
  description: string;
  badgeClass: string;
  borderClass: string;
  textColor: string;
  bgColor: string;
  nextTierName?: string;
  nextTierPoints?: number;
}

export const BADGE_TIERS: BadgeTier[] = [
  {
    id: 'novice',
    name: 'Mầm Non Toán Học',
    emoji: '🌱',
    minPoints: 0,
    maxPoints: 9,
    description: 'Khởi đầu niềm đam mê và tò mò với vẻ đẹp toán học.',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    borderClass: 'border-emerald-300',
    textColor: 'text-emerald-700',
    bgColor: 'bg-emerald-500',
    nextTierName: 'Thợ Giải Toán',
    nextTierPoints: 10,
  },
  {
    id: 'apprentice',
    name: 'Thợ Giải Toán',
    emoji: '📐',
    minPoints: 10,
    maxPoints: 49,
    description: 'Đã đóng góp những lời giải và bài viết hữu ích đầu tiên.',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    borderClass: 'border-sky-300',
    textColor: 'text-sky-700',
    bgColor: 'bg-sky-500',
    nextTierName: 'Nhà Khám Phá',
    nextTierPoints: 50,
  },
  {
    id: 'explorer',
    name: 'Nhà Khám Phá',
    emoji: '🔬',
    minPoints: 50,
    maxPoints: 99,
    description: 'Tích cực trao đổi, khám phá và chia sẻ tri thức cộng đồng.',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    borderClass: 'border-teal-300',
    textColor: 'text-teal-700',
    bgColor: 'bg-teal-500',
    nextTierName: 'Chuyên Gia Đại Số',
    nextTierPoints: 100,
  },
  {
    id: 'adept',
    name: 'Chuyên Gia Đại Số',
    emoji: '⚡',
    minPoints: 100,
    maxPoints: 249,
    description: 'Tư duy logic sắc bén, am hiểu sâu rộng các chủ đề toán.',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    borderClass: 'border-indigo-300',
    textColor: 'text-indigo-700',
    bgColor: 'bg-indigo-500',
    nextTierName: 'Bậc Thầy Giải Tích',
    nextTierPoints: 250,
  },
  {
    id: 'master',
    name: 'Bậc Thầy Giải Tích',
    emoji: '🌟',
    minPoints: 250,
    maxPoints: 499,
    description: 'Thành viên uy tín hàng đầu, sở hữu những bài viết sâu sắc.',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300 shadow-xs',
    borderClass: 'border-amber-400',
    textColor: 'text-amber-700',
    bgColor: 'bg-amber-500',
    nextTierName: 'Đại Sư Toán Học',
    nextTierPoints: 500,
  },
  {
    id: 'grandmaster',
    name: 'Đại Sư Toán Học',
    emoji: '👑',
    minPoints: 500,
    maxPoints: 999,
    description: 'Cột trụ tri thức và nguồn cảm hứng lớn của cộng đồng LensMath.',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-300 shadow-xs',
    borderClass: 'border-rose-400',
    textColor: 'text-rose-700',
    bgColor: 'bg-rose-500',
    nextTierName: 'Huyền Thoại Euler',
    nextTierPoints: 1000,
  },
  {
    id: 'legend',
    name: 'Huyền Thoại Euler',
    emoji: '🌌',
    minPoints: 1000,
    maxPoints: 2499,
    description: 'Đỉnh cao toán học, cống hiến vượt bậc và được mọi người tôn kính.',
    badgeClass: 'bg-purple-50 text-purple-800 border-purple-300 shadow-sm',
    borderClass: 'border-purple-400',
    textColor: 'text-purple-700',
    bgColor: 'bg-purple-600',
    nextTierName: 'Bất Tử Gauss',
    nextTierPoints: 2500,
  },
  {
    id: 'immortal',
    name: 'Bất Tử Gauss',
    emoji: '🏆',
    minPoints: 2500,
    maxPoints: Infinity,
    description: 'Huyền thoại bất tử của LensMath, tượng đài tri thức toán học.',
    badgeClass: 'bg-gradient-to-r from-amber-100 via-yellow-200 to-amber-100 text-amber-900 border-amber-400 shadow-md font-extrabold',
    borderClass: 'border-amber-500',
    textColor: 'text-amber-900',
    bgColor: 'bg-gradient-to-r from-amber-500 to-yellow-400',
  },
];

export function getCreditBadge(creditPoints = 0): BadgeTier {
  const points = Math.max(0, creditPoints);
  for (let i = BADGE_TIERS.length - 1; i >= 0; i--) {
    if (points >= BADGE_TIERS[i].minPoints) {
      return BADGE_TIERS[i];
    }
  }
  return BADGE_TIERS[0];
}

interface CreditBadgeProps {
  creditPoints?: number;
  showPoints?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

export const CreditBadge: React.FC<CreditBadgeProps> = ({
  creditPoints = 0,
  showPoints = false,
  size = 'xs',
  className = '',
}) => {
  const badge = getCreditBadge(creditPoints);

  const sizeClasses = {
    xs: 'text-[10px] px-1.5 py-0.2 gap-1 rounded-md',
    sm: 'text-[11px] px-2 py-0.5 gap-1 rounded-md font-semibold',
    md: 'text-xs px-2.5 py-1 gap-1.5 rounded-lg font-bold',
    lg: 'text-sm px-3 py-1.5 gap-2 rounded-xl font-extrabold',
  };

  return (
    <span
      className={`inline-flex items-center border font-medium transition-all ${badge.badgeClass} ${sizeClasses[size]} ${className}`}
      title={`${badge.emoji} ${badge.name} (${creditPoints} Credit) - ${badge.description}`}
    >
      <span className="shrink-0 select-none">{badge.emoji}</span>
      <span className="truncate">{badge.name}</span>
      {showPoints && (
        <span className="font-mono text-[9px] opacity-75 shrink-0">
          ({creditPoints})
        </span>
      )}
    </span>
  );
};
