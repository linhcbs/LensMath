'use client';

import { useState, FormEvent, useMemo, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import AuthLayout from '@/components/auth/AuthLayout';
import { useAuth } from '@/contexts/AuthContext';
import { ApiError } from '@/lib/api';

function getPasswordStrength(password: string): { level: number; label: string } {
  if (!password) return { level: 0, label: '' };
  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 10) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  if (score <= 2) return { level: 1, label: 'Yếu' };
  if (score <= 3) return { level: 2, label: 'Trung bình' };
  return { level: 3, label: 'Mạnh' };
}

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { resetPassword } = useAuth();

  const token = searchParams.get('token') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const strength = useMemo(() => getPasswordStrength(newPassword), [newPassword]);
  const strengthClass = strength.level === 1 ? 'weak' : strength.level === 2 ? 'medium' : 'strong';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!token) {
      setError('Token đặt lại mật khẩu không hợp lệ.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await resetPassword(token, newPassword);
      setSuccess(result.message || 'Mật khẩu đã được đặt lại thành công!');
      setTimeout(() => router.push('/auth/login'), 2000);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Đã xảy ra lỗi. Vui lòng thử lại.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (!token) {
    return (
      <AuthLayout>
        <div className="auth-form-header">
          <h2 className="auth-form-title">Liên kết không hợp lệ</h2>
          <p className="auth-form-subtitle">
            Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.{' '}
            <Link href="/auth/forgot-password">Yêu cầu liên kết mới</Link>
          </p>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <Link href="/auth/login" className="auth-back-link">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 12H5" />
          <polyline points="12 19 5 12 12 5" />
        </svg>
        Quay lại đăng nhập
      </Link>

      <div className="auth-form-header">
        <h2 className="auth-form-title">Đặt lại mật khẩu</h2>
        <p className="auth-form-subtitle">
          Nhập mật khẩu mới cho tài khoản của bạn.
        </p>
      </div>

      {error && (
        <div className="alert alert-error">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
            <path d="M8 4.5V8.5M8 10.5V11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          {error}
        </div>
      )}

      {success && (
        <div className="alert alert-success">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
            <path d="M5 8L7 10L11 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="reset-new-password">
            Mật khẩu mới
          </label>
          <div className="form-input-wrapper">
            <input
              id="reset-new-password"
              type={showPassword ? 'text' : 'password'}
              className="form-input"
              placeholder="Tối thiểu 6 ký tự"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={6}
              autoComplete="new-password"
              autoFocus
              style={{ paddingRight: '2.5rem' }}
            />
            <button
              type="button"
              className="form-input-icon"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              tabIndex={-1}
            >
              {showPassword ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                  <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                  <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>
          {newPassword && (
            <>
              <div className="password-strength">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className={`password-strength-bar ${i <= strength.level ? `active ${strengthClass}` : ''}`}
                  />
                ))}
              </div>
              <div className="password-strength-label">{strength.label}</div>
            </>
          )}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="reset-confirm-password">
            Xác nhận mật khẩu mới
          </label>
          <input
            id="reset-confirm-password"
            type={showPassword ? 'text' : 'password'}
            className={`form-input ${confirmPassword && newPassword !== confirmPassword ? 'error' : ''}`}
            placeholder="Nhập lại mật khẩu"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            autoComplete="new-password"
          />
          {confirmPassword && newPassword !== confirmPassword && (
            <div className="form-error">Mật khẩu không khớp</div>
          )}
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          disabled={isLoading || !!success}
          id="reset-submit-btn"
          style={{ marginTop: '0.5rem' }}
        >
          {isLoading ? (
            <>
              <span className="spinner" />
              Đang đặt lại...
            </>
          ) : success ? (
            'Đã đặt lại thành công ✓'
          ) : (
            'Đặt lại mật khẩu'
          )}
        </button>
      </form>
    </AuthLayout>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <AuthLayout>
        <div className="auth-form-header">
          <h2 className="auth-form-title">Đang tải...</h2>
        </div>
      </AuthLayout>
    }>
      <ResetPasswordForm />
    </Suspense>
  );
}
