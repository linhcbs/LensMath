'use client';

import React from 'react';
import Link from 'next/link';
import { Sigma, ArrowUpRight, Heart } from 'lucide-react';
import { LensMathLogo } from './LensMathLogo';

interface AppFooterProps {
  /** Optional variant: 'dark' (default for Hero/Landing/About) or 'light' (for standard blog pages) */
  variant?: 'dark' | 'light';
}

export function AppFooter({ variant = 'dark' }: AppFooterProps) {
  const isDark = variant === 'dark';

  return (
    <footer
      className={`w-full border-t transition-colors ${isDark
        ? 'bg-[#0E1520] border-white/10 text-white'
        : 'bg-[#1E2A45] border-[#141D30] text-white'
        }`}
    >
      {/* Upper footer content */}
      <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Brand column */}
        <div className="md:col-span-5 flex flex-col gap-4">
          <Link href="/" className="text-2xl font-extrabold tracking-tight text-white flex items-center gap-2.5 w-fit group">
            <LensMathLogo size={36} className="transition-transform duration-200 group-hover:scale-105" />
            <span className="flex items-center gap-1">
              Lens<span className="text-[#E8B84B]">Math</span>
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#E8B84B]/20 text-[#E8B84B] border border-[#E8B84B]/30 font-semibold">
              v1.0
            </span>
          </Link>
          <p className="text-sm text-slate-300/80 leading-relaxed max-w-sm">
            Nền tảng cộng đồng về <strong>Toán học</strong> và <strong>Nghệ thuật</strong>. Soạn thảo LaTeX chuẩn KaTeX, chia sẻ bài viết và hỏi-đáp trực quan.
          </p>
          <div className="flex items-center gap-3 text-xs text-[#E8B84B] font-mono">
            <span className="flex items-center gap-1">
              <Sigma size={14} />
              Powered by KaTeX
            </span>
            <span>•</span>
            <span>Next.js 16 &amp; NestJS</span>
          </div>
        </div>

        {/* Quick links */}
        <div className="md:col-span-3 flex flex-col gap-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#E8B84B] font-mono">
            Điều hướng
          </h4>
          <ul className="flex flex-col gap-2 text-sm text-slate-300">
            <li>
              <Link href="/" className="hover:text-[#E8B84B] transition-colors flex items-center gap-1 w-fit">
                Trang chủ
              </Link>
            </li>
            <li>
              <Link href="/blog" className="hover:text-[#E8B84B] transition-colors flex items-center gap-1 w-fit">
                Blog Kiến thức
              </Link>
            </li>
            {process.env.NEXT_PUBLIC_ENABLE_ABOUT === 'true' && (
              <li>
                <Link href="/about" className="hover:text-[#E8B84B] transition-colors flex items-center gap-1 w-fit">
                  About Us
                </Link>
              </li>
            )}
            <li>
              <Link href="/editor" className="hover:text-[#E8B84B] transition-colors flex items-center gap-1 w-fit">
                Trình soạn thảo LaTeX
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-[#E8B84B] transition-colors flex items-center gap-1 w-fit">
                Điều khoản sử dụng
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-[#E8B84B] transition-colors flex items-center gap-1 w-fit">
                Chính sách bảo mật
              </Link>
            </li>
          </ul>
        </div>

        {/* Features summary column */}
        <div className="md:col-span-4 flex flex-col gap-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#E8B84B] font-mono">
            Tính năng cốt lõi
          </h4>
          <ul className="flex flex-col gap-2 text-xs text-slate-300/80">
            <li className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E8B84B]" />
              Render công thức toán LaTeX real-time với cú pháp $...$ và $$...$$
            </li>
            <li className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
              Soạn thảo Markdown với MathToolbar hỗ trợ ký hiệu nhanh
            </li>
            <li className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Diễn đàn Hỏi-Đáp và Thảo luận phân tầng
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom copyright bar */}
      <div className="border-t border-white/10 bg-black/20 py-5 px-6 text-xs text-slate-400">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-1">
            <span>&copy; {new Date().getFullYear()} LensMath Project. Built with</span>
            <Heart size={12} className="text-red-400 fill-red-400 mx-0.5" />
            <span>for Math &amp; Art lovers.</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-slate-400">
            <Link href="/" className="hover:text-white transition-colors">Trang chủ</Link>
            <Link href="/blog" className="hover:text-white transition-colors">Blog</Link>
            {process.env.NEXT_PUBLIC_ENABLE_ABOUT === 'true' && (
              <Link href="/about" className="hover:text-white transition-colors">About Us</Link>
            )}
            <Link href="/terms" className="hover:text-[#E8B84B] transition-colors">Điều khoản</Link>
            <Link href="/privacy" className="hover:text-[#E8B84B] transition-colors">Bảo mật</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
