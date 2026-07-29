'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import AuthLayout from '@/components/auth/AuthLayout';
import { useAuth } from '@/contexts/AuthContext';
import { ApiError } from '@/lib/api';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const { verifyEmail, loginWithTokens } = useAuth();
  const router = useRouter();

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Mã xác thực email không tồn tại hoặc không hợp lệ.');
      return;
    }

    const doVerify = async () => {
      try {
        const res = await verifyEmail(token);
        setStatus('success');
        setMessage(res.message || 'Xác thực email thành công! Đang đăng nhập...');

        // Nếu backend trả về tokens, tự đăng nhập và redirect về trang chính
        if (res.accessToken && res.refreshToken) {
          await loginWithTokens(res.accessToken, res.refreshToken);
          // Redirect về trang chính sau 1.5 giây để user thấy thông báo
          setTimeout(() => {
            router.push('/');
          }, 1500);
        }
      } catch (err) {
        setStatus('error');
        if (err instanceof ApiError) {
          setMessage(err.message);
        } else {
          setMessage('Xác thực email thất bại hoặc mã xác thực đã hết hạn.');
        }
      }
    };

    doVerify();
  }, [token, verifyEmail, loginWithTokens, router]);

  return (
    <AuthLayout>
      <div className="auth-form-header">
        <h2 className="auth-form-title">Xác thực Email</h2>
        <p className="auth-form-subtitle">
          {status === 'loading' && 'Đang xác thực địa chỉ email của bạn...'}
          {status === 'success' && 'Tài khoản của bạn đã được kích hoạt thành công!'}
          {status === 'error' && 'Không thể xác thực tài khoản.'}
        </p>
      </div>

      {status === 'loading' && (
        <div style={{ textAlign: 'center', padding: '2rem 0' }}>
          <span className="spinner" style={{ width: '32px', height: '32px' }} />
        </div>
      )}

      {status === 'success' && (
        <div className="alert alert-success">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
            <path d="M5 8L7 10L11 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {message}
        </div>
      )}

      {status === 'success' && (
        <div style={{ textAlign: 'center', padding: '1rem 0' }}>
          <span className="spinner" style={{ width: '20px', height: '20px' }} />
          <p style={{ marginTop: '0.75rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            Đang chuyển hướng về trang chính...
          </p>
        </div>
      )}

      {status === 'error' && (
        <>
          <div className="alert alert-error">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
              <path d="M8 4.5V8.5M8 10.5V11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            {message}
          </div>
          <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
            <button
              className="btn btn-primary"
              style={{ display: 'inline-block' }}
              onClick={() => router.push('/auth/login')}
            >
              Chuyển tới Đăng nhập
            </button>
          </div>
        </>
      )}
    </AuthLayout>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={
      <AuthLayout>
        <div className="auth-form-header">
          <h2 className="auth-form-title">Đang tải...</h2>
        </div>
      </AuthLayout>
    }>
      <VerifyEmailContent />
    </Suspense>
  );
}
