'use client';

import { ReactNode } from 'react';

interface AuthLayoutProps {
  children: ReactNode;
}

export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="auth-layout">
      {/* Brand Panel — visible on desktop */}
      <div className="auth-brand-panel">
        {/* Floating math symbols */}
        <span className="floating-symbol">∑</span>
        <span className="floating-symbol">∫</span>
        <span className="floating-symbol">π</span>
        <span className="floating-symbol">∞</span>
        <span className="floating-symbol">√</span>

        <div className="auth-brand-content">
          <h1 className="auth-brand-logo">
            Lens<span>Math</span>
          </h1>
          <p className="auth-brand-tagline">
            Nơi giao thoa giữa Toán học và Nghệ thuật.<br />
            Khám phá, chia sẻ và kết nối với cộng đồng yêu Toán.
          </p>
          <div className="auth-brand-formula">
            <code>e^(iπ) + 1 = 0</code>
          </div>
        </div>
      </div>

      {/* Form Panel */}
      <div className="auth-form-panel">
        <div className="auth-form-container auth-fade-in">
          {/* Mobile brand — shown below 1024px */}
          <div className="auth-mobile-brand">
            <span className="auth-mobile-brand-text">
              Lens<span>Math</span>
            </span>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
