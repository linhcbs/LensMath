'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';

function HomeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, logout, isLoading, loginWithTokens } = useAuth();

  const [apiResult, setApiResult] = useState<{
    endpoint: string;
    status: number | string;
    data: unknown;
  } | null>(null);
  const [testingApi, setTestingApi] = useState(false);

  // Xử lý Google OAuth callback: đọc tokens từ URL query params
  useEffect(() => {
    const oauthToken = searchParams.get('token');
    const oauthRefreshToken = searchParams.get('refreshToken');

    if (oauthToken && oauthRefreshToken) {
      loginWithTokens(oauthToken, oauthRefreshToken).catch(() => {
        // Nếu token không hợp lệ, bỏ qua
      }).finally(() => {
        // Xóa tokens khỏi URL để URL sạch
        router.replace('/');
      });
    }
  }, [searchParams, loginWithTokens, router]);

  const testEndpoint = async (endpoint: string, requiresAuth = false) => {
    setTestingApi(true);
    setApiResult(null);
    try {
      const headers: Record<string, string> = {};
      if (requiresAuth) {
        const token = localStorage.getItem('lensmath_access_token');
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
      }

      const res = await fetch(`http://localhost:4000/api${endpoint}`, { headers });
      const data = await res.json();
      setApiResult({
        endpoint,
        status: res.status,
        data,
      });
    } catch (err: unknown) {
      setApiResult({
        endpoint,
        status: 'Error',
        data: err instanceof Error ? err.message : 'Không thể kết nối Backend',
      });
    } finally {
      setTestingApi(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--surface)' }}>
      {/* Header / Navbar */}
      <header className="w-full border-b border-[var(--border)] bg-[#1E2A45] text-white px-6 py-4 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <Link href="/" className="text-2xl font-bold tracking-tight text-white flex items-center gap-1">
            Lens<span style={{ color: 'var(--accent)' }}>Math</span>
          </Link>
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/10 text-amber-300 font-mono">
            Phase 1: Auth & Roles
          </span>
        </div>

        <div className="flex items-center gap-4">
          {isLoading ? (
            <span className="text-sm text-gray-300">Đang tải...</span>
          ) : user ? (
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-sm font-semibold text-white">{user.username}</div>
                <div className="text-xs text-amber-300 font-mono">Role: {user.role}</div>
              </div>
              <button
                onClick={logout}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-md border border-white/20 text-white hover:bg-white/10 transition"
              >
                Đăng xuất
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <span className="text-xs px-2.5 py-1 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                Guest Mode
              </span>
              <Link
                href="/auth/login"
                className="px-4 py-1.5 text-sm font-semibold rounded-md bg-amber-400 text-slate-900 hover:bg-amber-300 transition"
              >
                Đăng nhập
              </Link>
              <Link
                href="/auth/register"
                className="px-4 py-1.5 text-sm font-semibold rounded-md border border-white/20 text-white hover:bg-white/10 transition"
              >
                Đăng ký
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* Hero Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-12 flex flex-col gap-10">
        <section className="text-center py-8 px-6 rounded-2xl bg-gradient-to-b from-[#1E2A45] to-[#141D30] text-white shadow-xl relative overflow-hidden">
          <div className="relative z-10 max-w-2xl mx-auto flex flex-col gap-4">
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
              Nơi giao thoa giữa <span style={{ color: 'var(--accent)' }}>Toán học</span> & <span className="text-sky-300">Nghệ thuật</span>
            </h1>
            <p className="text-base text-gray-300 leading-relaxed">
              Cộng đồng thảo luận toán học trực quan, chia sẻ blog và hỏi-đáp với sự hỗ trợ công thức LaTeX chuẩn xác.
            </p>
            {user ? (
              <div className="inline-flex items-center justify-center gap-2 mt-2 px-4 py-2 rounded-lg bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-sm">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
                Bạn đã đăng nhập với tài khoản <strong>{user.email}</strong> ({user.role})
              </div>
            ) : (
              <div className="inline-flex items-center justify-center gap-2 mt-2 px-4 py-2 rounded-lg bg-amber-500/20 border border-amber-500/30 text-amber-300 text-sm">
                <span>Chế độ Guest: Bạn đang truy cập với quyền xem. Đăng nhập để kích hoạt đầy đủ tính năng Member.</span>
              </div>
            )}
          </div>
        </section>

        {/* Phase 1 Verification Panel */}
        <section className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm flex flex-col gap-6">
          <div>
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-amber-500"></span>
              Kiểm tra Phân quyền & Middleware (Phase 1)
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Thử nghiệm gọi các API được bảo vệ để xác thực hệ thống phân quyền (Guest / Member / Admin).
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Public API */}
            <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 flex flex-col justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  Guest / Member / Admin
                </span>
                <h3 className="font-semibold text-slate-800 mt-2">Public Endpoint</h3>
                <p className="text-xs text-slate-500 mt-1">GET /api/public-content</p>
              </div>
              <button
                onClick={() => testEndpoint('/public-content', false)}
                disabled={testingApi}
                className="w-full py-2 text-xs font-semibold rounded bg-slate-800 text-white hover:bg-slate-700 transition"
              >
                Thử Gọi API (Public)
              </button>
            </div>

            {/* Member API */}
            <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 flex flex-col justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  Member & Admin
                </span>
                <h3 className="font-semibold text-slate-800 mt-2">Member Endpoint</h3>
                <p className="text-xs text-slate-500 mt-1">GET /api/member-content (JWT Guard)</p>
              </div>
              <button
                onClick={() => testEndpoint('/member-content', true)}
                disabled={testingApi}
                className="w-full py-2 text-xs font-semibold rounded bg-blue-600 text-white hover:bg-blue-500 transition"
              >
                Thử Gọi API (Member)
              </button>
            </div>

            {/* Admin API */}
            <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 flex flex-col justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-purple-600 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                  Admin Only
                </span>
                <h3 className="font-semibold text-slate-800 mt-2">Admin Endpoint</h3>
                <p className="text-xs text-slate-500 mt-1">GET /api/admin-content (Roles Guard)</p>
              </div>
              <button
                onClick={() => testEndpoint('/admin-content', true)}
                disabled={testingApi}
                className="w-full py-2 text-xs font-semibold rounded bg-purple-600 text-white hover:bg-purple-500 transition"
              >
                Thử Gọi API (Admin)
              </button>
            </div>
          </div>

          {/* API Response Display */}
          {apiResult && (
            <div className="p-4 rounded-lg bg-slate-900 text-slate-100 font-mono text-xs overflow-x-auto flex flex-col gap-2">
              <div className="flex items-center justify-between text-slate-400 border-b border-slate-800 pb-2">
                <span>Endpoint: {apiResult.endpoint}</span>
                <span className={`px-2 py-0.5 rounded ${apiResult.status === 200 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                  HTTP Status: {apiResult.status}
                </span>
              </div>
              <pre className="whitespace-pre-wrap mt-1">{JSON.stringify(apiResult.data, null, 2)}</pre>
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        LensMath Project — Phase 1 Authentication & Authorization Module Complete.
      </footer>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Đang tải...</div>}>
      <HomeContent />
    </Suspense>
  );
}
