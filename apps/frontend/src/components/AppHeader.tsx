'use client';

import React, { Suspense, useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { NotificationBell } from './NotificationBell';
import { LensMathLogo } from './LensMathLogo';
import {
  PenSquare,
  LogOut,
  LogIn,
  UserPlus,
  FileEdit,
  ShieldAlert,
  Award,
  Menu,
  X,
} from 'lucide-react';

function MyPostsButton() {
  const pathname = usePathname();
  const isActive = pathname === '/my-posts';

  return (
    <Link
      href="/my-posts"
      className={`flex items-center gap-1.5 mr-2 px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors ${isActive
          ? 'border-[#E8B84B] bg-[#E8B84B]/20 text-[#E8B84B]'
          : 'border-white/20 text-white/90 hover:text-white hover:bg-white/10'
        }`}
      title="Xem và quản lý bài viết của bạn"
    >
      <FileEdit size={13} />
      <span>Bài viết của tôi</span>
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (href: string) => pathname === href;
  const isAdmin = user?.role === 'ADMIN';

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Close on Escape key
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, []);

  // Close mobile menu on resize >= 1150px
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1150) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileMenuOpen]);

  return (
    <header className="sticky top-0 z-40 flex flex-col w-full shadow-md">
      {/* ─── Main bar ─── */}
      <div className="h-16 bg-[#1E2A45] text-white px-4 sm:px-6 flex items-center justify-between border-b border-[#141D30]">

        {/* ── LEFT ── */}
        <div className="flex items-center gap-3 min-w-0">
          {/* Logo */}
          <Link
            href="/"
            className="text-xl font-extrabold tracking-tight text-white flex items-center gap-2 shrink-0 group"
          >
            <LensMathLogo size={30} className="transition-transform duration-200 group-hover:scale-105" />
            <span className="flex items-center gap-0.5">
              Lens<span className="text-[#E8B84B]">Math</span>
            </span>
          </Link>

          {/* Page badge (desktop only >= 1150px) */}
          {pageName && (
            <span className="hidden min-[1150px]:inline text-[10px] px-2.5 py-0.5 rounded-full bg-white/10 text-[#E8B84B] font-mono font-semibold border border-white/10 shrink-0">
              {pageName}
            </span>
          )}

          {/* Separator */}
          <span className="h-4 w-px bg-white/20 hidden min-[1150px]:block shrink-0" />

          {/* Desktop Nav links (visible only on >= 1150px) */}
          <nav className="hidden min-[1150px]:flex items-center gap-1">
            <Link
              href="/"
              className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${isActive('/') ? 'text-[#E8B84B]' : 'text-white/80 hover:text-white hover:bg-white/8'
                }`}
            >
              Home
            </Link>
            <Link
              href="/blog"
              className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${isActive('/blog') || pathname.startsWith('/blog/')
                  ? 'text-[#E8B84B]'
                  : 'text-white/80 hover:text-white hover:bg-white/8'
                }`}
            >
              Blog
            </Link>
            {process.env.NEXT_PUBLIC_ENABLE_ABOUT === 'true' && (
              <Link
                href="/about"
                className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${isActive('/about')
                    ? 'text-[#E8B84B]'
                    : 'text-white/80 hover:text-white hover:bg-white/8'
                  }`}
              >
                About Us
              </Link>
            )}

            {/* Admin dedicated Reports Tab */}
            {isAdmin && (
              <Link
                href="/admin/reports"
                className={`flex items-center gap-1.5 px-3 py-1 text-sm font-bold rounded-md transition-colors ${isActive('/admin/reports') || pathname.startsWith('/admin')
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
        <div className="flex items-center gap-1.5 min-[1150px]:gap-2 shrink-0">
          {isLoading ? (
            <span className="text-xs text-white/50 font-mono animate-pulse">Đang tải...</span>
          ) : user ? (
            <>
              {/* Notification Bell (always visible) */}
              <NotificationBell />

              {/* My posts button (desktop >= 1150px) */}
              <div className="hidden min-[1150px]:block">
                <Suspense fallback={null}>
                  <MyPostsButton />
                </Suspense>
              </div>

              {/* New post button (desktop >= 1150px) */}
              {!hideNewPostButton && (
                <Link
                  href="/editor"
                  className="hidden min-[1150px]:flex items-center gap-1.5 mr-2 px-3.5 py-1.5 text-xs font-bold rounded-md bg-[#E8B84B] hover:bg-[#F0CC70] text-[#1A1E2C] transition-colors shadow-sm"
                >
                  <span>+ Bài viết mới</span>
                  <PenSquare size={13} />
                </Link>
              )}

              {/* Avatar — desktop >= 1150px */}
              <Link
                href="/profile"
                className="hidden min-[1150px]:flex items-center gap-2 mr-1 group rounded-md px-1.5 py-1 hover:bg-white/10 transition-colors"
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

              {/* Logout (desktop >= 1150px) */}
              <button
                onClick={logout}
                title="Đăng xuất"
                className="hidden min-[1150px]:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-white/20 text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <LogOut size={13} />
                <span>Đăng xuất</span>
              </button>
            </>
          ) : (
            <>
              <span className="hidden min-[1150px]:inline text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono">
                Guest
              </span>
              <Link
                href="/auth/login"
                className="hidden min-[1150px]:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-white/20 text-white hover:bg-white/10 transition-colors"
              >
                <LogIn size={13} />
                <span>Đăng nhập</span>
              </Link>
              <Link
                href="/auth/register"
                className="hidden min-[1150px]:flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-md bg-[#E8B84B] hover:bg-[#F0CC70] text-[#1A1E2C] transition-colors"
              >
                <UserPlus size={13} />
                <span>Đăng ký</span>
              </Link>
            </>
          )}

          {/* Hamburger (3 gạch) – visible when < 1150px */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="min-[1150px]:hidden p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
            aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* ─── Slider Navigation Drawer (< 1150px) ─── */}
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/60 backdrop-blur-xs z-50 transition-opacity duration-300 min-[1150px]:hidden ${mobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        onClick={() => setMobileMenuOpen(false)}
      />

      {/* Slider Drawer Panel */}
      <div
        className={`fixed top-0 right-0 h-full w-[300px] sm:w-[340px] max-w-[85vw] bg-[#1E2A45] text-white z-50 shadow-2xl flex flex-col transform transition-transform duration-300 ease-in-out min-[1150px]:hidden ${mobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
      >
        {/* Drawer Header */}
        <div className="h-16 px-5 border-b border-[#141D30] flex items-center justify-between shrink-0 bg-[#141D30]/60">
          <div className="flex items-center gap-2">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="text-lg font-extrabold tracking-tight text-white flex items-center gap-0.5"
            >
              Lens<span className="text-[#E8B84B]">Math</span>
            </Link>
            {pageName && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-[#E8B84B] font-mono font-semibold">
                {pageName}
              </span>
            )}
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="p-1.5 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
            aria-label="Đóng menu"
          >
            <X size={20} />
          </button>
        </div>

        {/* User Card inside Slider Nav */}
        {user ? (
          <div className="p-4 border-b border-white/10 bg-white/5">
            <Link
              href="/profile"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 group"
            >
              <div className="w-10 h-10 rounded-full bg-[#E8B84B]/20 border border-[#E8B84B]/50 text-[#E8B84B] flex items-center justify-center font-bold text-sm overflow-hidden shrink-0 group-hover:border-[#E8B84B] transition-colors">
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.displayName || user.username} className="w-full h-full object-cover" />
                ) : (
                  (user.displayName || user.username).substring(0, 2).toUpperCase()
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-white group-hover:text-[#E8B84B] transition-colors truncate flex items-center gap-1.5">
                  <span className="truncate">{user.displayName || user.username}</span>
                  {isAdmin && (
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-red-500/30 text-red-300 font-bold border border-red-500/40 shrink-0">
                      ADMIN
                    </span>
                  )}
                </div>
                <div className="text-xs text-[#E8B84B] font-mono truncate">@{user.username}</div>
              </div>
            </Link>
          </div>
        ) : (
          <div className="p-4 border-b border-white/10 bg-white/5 flex items-center justify-between">
            <span className="text-xs text-white/70">Bạn đang là khách</span>
            <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono">
              Guest
            </span>
          </div>
        )}

        {/* Navigation & Action Links */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-1.5">
          <div className="text-[11px] font-semibold text-white/40 uppercase tracking-wider px-3 mb-1">
            Điều hướng
          </div>
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${isActive('/') ? 'bg-[#E8B84B]/15 text-[#E8B84B]' : 'text-white/80 hover:bg-white/8 hover:text-white'
              }`}
          >
            Home
          </Link>
          <Link
            href="/blog"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${isActive('/blog') || pathname.startsWith('/blog/') ? 'bg-[#E8B84B]/15 text-[#E8B84B]' : 'text-white/80 hover:bg-white/8 hover:text-white'
              }`}
          >
            Blog
          </Link>
          {process.env.NEXT_PUBLIC_ENABLE_ABOUT === 'true' && (
            <Link
              href="/about"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${isActive('/about') ? 'bg-[#E8B84B]/15 text-[#E8B84B]' : 'text-white/80 hover:bg-white/8 hover:text-white'
                }`}
            >
              About Us
            </Link>
          )}

          {isAdmin && (
            <Link
              href="/admin/reports"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold text-red-300 hover:bg-red-500/15 transition-colors"
            >
              <ShieldAlert size={16} />
              Báo cáo vi phạm
            </Link>
          )}

          <div className="my-2 border-t border-white/10" />

          {/* User actions */}
          {user ? (
            <>
              <div className="text-[11px] font-semibold text-white/40 uppercase tracking-wider px-3 mb-1">
                Tài khoản & Bài viết
              </div>

              {!hideNewPostButton && (
                <Link
                  href="/editor"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-[#E8B84B] text-[#1A1E2C] hover:bg-[#F0CC70] transition-colors shadow-sm mb-1"
                >
                  <PenSquare size={16} />
                  <span>+ Bài viết mới</span>
                </Link>
              )}

              <Link
                href="/my-posts"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${isActive('/my-posts') ? 'bg-[#E8B84B]/15 text-[#E8B84B]' : 'text-white/80 hover:bg-white/8 hover:text-white'
                  }`}
              >
                <FileEdit size={16} />
                <span>Bài viết của tôi</span>
              </Link>

              <Link
                href="/profile"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${isActive('/profile') ? 'bg-[#E8B84B]/15 text-[#E8B84B]' : 'text-white/80 hover:bg-white/8 hover:text-white'
                  }`}
              >
                <Award size={16} />
                <span>Hồ sơ cá nhân</span>
              </Link>

              <div className="mt-auto pt-4 border-t border-white/10">
                <button
                  onClick={() => { logout(); setMobileMenuOpen(false); }}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors text-left w-full cursor-pointer"
                >
                  <LogOut size={16} />
                  <span>Đăng xuất</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="text-[11px] font-semibold text-white/40 uppercase tracking-wider px-3 mb-1">
                Tài khoản
              </div>
              <Link
                href="/auth/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white hover:bg-white/10 transition-colors border border-white/20 mb-2"
              >
                <LogIn size={16} />
                <span>Đăng nhập</span>
              </Link>
              <Link
                href="/auth/register"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-[#E8B84B] text-[#1A1E2C] hover:bg-[#F0CC70] transition-colors shadow-sm"
              >
                <UserPlus size={16} />
                <span>Đăng ký tài khoản</span>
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
