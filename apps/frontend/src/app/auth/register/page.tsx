'use client';

import { useState, FormEvent, useMemo, useRef } from 'react';
import Link from 'next/link';
import ReCAPTCHA from 'react-google-recaptcha';
import AuthLayout from '@/components/auth/AuthLayout';
import { useAuth } from '@/contexts/AuthContext';
import { ApiError, getApiUrl } from '@/lib/api';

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

export default function RegisterPage() {
  const { register } = useAuth();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [captchaToken, setCaptchaToken] = useState<string>('');
  const recaptchaRef = useRef<ReCAPTCHA>(null);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  const strengthClass = strength.level === 1 ? 'weak' : strength.level === 2 ? 'medium' : 'strong';

  const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (password !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }

    if (username.length < 3) {
      setError('Tên người dùng phải có ít nhất 3 ký tự.');
      return;
    }

    if (siteKey && !captchaToken) {
      setError('Vui lòng hoàn thành xác thực reCAPTCHA trước khi tạo tài khoản.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await register(username, email, password, captchaToken || undefined);
      setSuccess(result.message || 'Đăng ký thành công! Vui lòng kiểm tra email bao gồm cả spam, thư rác để xác thực tài khoản.');
      // Reset captcha after successful registration
      recaptchaRef.current?.reset();
      setCaptchaToken('');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Đã xảy ra lỗi. Vui lòng thử lại.');
      }
      // Reset captcha on error so user can retry
      recaptchaRef.current?.reset();
      setCaptchaToken('');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="auth-form-header">
        <h2 className="auth-form-title">Tạo tài khoản</h2>
        <p className="auth-form-subtitle">
          Đã có tài khoản?{' '}
          <Link href="/auth/login">Đăng nhập</Link>
        </p>
      </div>

      {error && (
        <div className="alert alert-error">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
            <path d="M8 4.5V8.5M8 10.5V11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          {error}
        </div>
      )}

      {success && (
        <div className="alert alert-success">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
            <path d="M5 8L7 10L11 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="register-username">
            Tên người dùng
          </label>
          <input
            id="register-username"
            type="text"
            className="form-input"
            placeholder="mathwizard42"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            minLength={3}
            autoComplete="username"
            autoFocus
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="register-email">
            Email
          </label>
          <input
            id="register-email"
            type="email"
            className="form-input"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="register-password">
            Mật khẩu
          </label>
          <div className="form-input-wrapper">
            <input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              className="form-input"
              placeholder="Tối thiểu 6 ký tự"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              autoComplete="new-password"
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
          {password && (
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
          <label className="form-label" htmlFor="register-confirm-password">
            Xác nhận mật khẩu
          </label>
          <input
            id="register-confirm-password"
            type={showPassword ? 'text' : 'password'}
            className={`form-input ${confirmPassword && password !== confirmPassword ? 'error' : ''}`}
            placeholder="Nhập lại mật khẩu"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            autoComplete="new-password"
          />
          {confirmPassword && password !== confirmPassword && (
            <div className="form-error">Mật khẩu không khớp</div>
          )}
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)', cursor: 'pointer', lineHeight: 1.5 }}>
            <input type="checkbox" required style={{ accentColor: 'var(--accent)', marginTop: '0.2rem' }} />
            Tôi đồng ý với{' '}
            <span>
              <a href="#" style={{ color: 'var(--accent-dark)', fontWeight: 600, textDecoration: 'none' }}>Điều khoản sử dụng</a>
              {' '}và{' '}
              <a href="#" style={{ color: 'var(--accent-dark)', fontWeight: 600, textDecoration: 'none' }}>Chính sách bảo mật</a>
            </span>
          </label>
        </div>

        {/* reCAPTCHA v2 – chỉ hiển thị khi NEXT_PUBLIC_RECAPTCHA_SITE_KEY được cấu hình */}
        {siteKey && (
          <div style={{ marginBottom: '1.25rem', display: 'flex', justifyContent: 'center' }}>
            <ReCAPTCHA
              ref={recaptchaRef}
              sitekey={siteKey}
              onChange={(token) => setCaptchaToken(token ?? '')}
              onExpired={() => setCaptchaToken('')}
              onErrored={() => setCaptchaToken('')}
              theme="light"
            />
          </div>
        )}

        <button type="submit" className="btn btn-primary max-w-full" disabled={isLoading} id="register-submit-btn" style={{ width: '100%' }}>
          {isLoading ? (
            <>
              <span className="spinner" />
              Đang tạo tài khoản...
            </>
          ) : (
            'Tạo tài khoản'
          )}
        </button>
      </form>

      <div className="auth-divider">hoặc</div>

      <button
        type="button"
        className="btn btn-outline"
        id="google-register-btn"
        onClick={() => { window.location.href = `${getApiUrl()}/auth/google`; }}
      >
        <svg className="google-icon" viewBox="0 0 48 48">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        </svg>
        Đăng ký với Google
      </button>
    </AuthLayout>
  );
}
