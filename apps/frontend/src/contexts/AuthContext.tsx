'use client';

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { authApi, ApiError } from '@/lib/api';

interface User {
  id: string;
  username: string;
  displayName: string | null;
  email: string;
  role: string;
  avatarUrl: string | null;
}

interface AuthContextType {
  user: User | null;
  accessToken: string | null;
  isLoading: boolean;
  login: (email: string, password: string, captchaToken?: string) => Promise<void>;
  loginWithTokens: (accessToken: string, refreshToken: string) => Promise<void>;
  register: (username: string, email: string, password: string, captchaToken?: string) => Promise<{ message: string }>;
  verifyEmail: (token: string) => Promise<{ message: string; accessToken?: string; refreshToken?: string; user?: User }>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<{ message: string }>;
  resetPassword: (token: string, newPassword: string) => Promise<{ message: string }>;
  refreshUser: () => Promise<void>;
  updateUser: (partial: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = 'lensmath_access_token';
const REFRESH_KEY = 'lensmath_refresh_token';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearAuth = useCallback(() => {
    setUser(null);
    setAccessToken(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
  }, []);

  // Try to restore session on mount
  useEffect(() => {
    const restore = async () => {
      const storedToken = localStorage.getItem(TOKEN_KEY);
      const refreshToken = localStorage.getItem(REFRESH_KEY);

      if (!storedToken && !refreshToken) {
        setIsLoading(false);
        return;
      }

      if (storedToken) {
        try {
          const profile = await authApi.getProfile(storedToken);
          setUser({
            id: profile.id,
            username: profile.username,
            displayName: profile.displayName,
            email: profile.email,
            role: profile.role,
            avatarUrl: profile.avatarUrl,
          });
          setAccessToken(storedToken);
          setIsLoading(false);
          return;
        } catch (err: any) {
          if (err instanceof ApiError && err.status === 401) {
            // Token expired, continue to refresh token logic
          } else if (err instanceof ApiError && err.status === 0) {
            // Network issue: keep stored token to avoid unexpected logout
            setAccessToken(storedToken);
            setIsLoading(false);
            return;
          }
        }
      }

      // Try refresh token if access token was expired or missing
      if (refreshToken) {
        try {
          const result = await authApi.refresh(refreshToken);
          localStorage.setItem(TOKEN_KEY, result.accessToken);
          localStorage.setItem(REFRESH_KEY, result.refreshToken);
          setAccessToken(result.accessToken);
          const profile = await authApi.getProfile(result.accessToken);
          setUser({
            id: profile.id,
            username: profile.username,
            displayName: profile.displayName,
            email: profile.email,
            role: profile.role,
            avatarUrl: profile.avatarUrl,
          });
        } catch (err: any) {
          if (err instanceof ApiError && (err.status === 401 || err.status === 400)) {
            clearAuth();
          }
        }
      } else {
        clearAuth();
      }

      setIsLoading(false);
    };

    restore();

    const handleAuthUpdated = (e: any) => {
      const detail = e.detail;
      if (detail?.accessToken) {
        setAccessToken(detail.accessToken);
      }
    };

    const handleAuthCleared = () => {
      setUser(null);
      setAccessToken(null);
    };

    window.addEventListener('lensmath_auth_updated', handleAuthUpdated);
    window.addEventListener('lensmath_auth_cleared', handleAuthCleared);

    return () => {
      window.removeEventListener('lensmath_auth_updated', handleAuthUpdated);
      window.removeEventListener('lensmath_auth_cleared', handleAuthCleared);
    };
  }, [clearAuth]);

  const login = useCallback(async (email: string, password: string, captchaToken?: string) => {
    const result = await authApi.login({ email, password, captchaToken });
    localStorage.setItem(TOKEN_KEY, result.accessToken);
    localStorage.setItem(REFRESH_KEY, result.refreshToken);
    setAccessToken(result.accessToken);
    setUser({
      id: result.user.id,
      username: result.user.username,
      displayName: (result.user as any).displayName ?? null,
      email: result.user.email,
      role: result.user.role,
      avatarUrl: result.user.avatarUrl,
    });
  }, []);

  /**
   * loginWithTokens: Dùng khi đã có accessToken + refreshToken (OAuth callback, verify-email).
   * Lưu tokens vào localStorage và fetch profile để set user state.
   */
  const loginWithTokens = useCallback(async (newAccessToken: string, newRefreshToken: string) => {
    localStorage.setItem(TOKEN_KEY, newAccessToken);
    localStorage.setItem(REFRESH_KEY, newRefreshToken);
    setAccessToken(newAccessToken);
    const profile = await authApi.getProfile(newAccessToken);
    setUser({
      id: profile.id,
      username: profile.username,
      displayName: profile.displayName,
      email: profile.email,
      role: profile.role,
      avatarUrl: profile.avatarUrl,
    });
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;
    try {
      const profile = await authApi.getProfile(token);
      setUser({
        id: profile.id,
        username: profile.username,
        displayName: profile.displayName,
        email: profile.email,
        role: profile.role,
        avatarUrl: profile.avatarUrl,
      });
    } catch {
      // Ignore refresh user failures
    }
  }, []);

  const updateUser = useCallback((partial: Partial<User>) => {
    setUser(prev => prev ? { ...prev, ...partial } : prev);
  }, []);

  const register = useCallback(async (username: string, email: string, password: string, captchaToken?: string) => {
    const result = await authApi.register({ username, email, password, captchaToken });
    return result as { message: string };
  }, []);

  const verifyEmail = useCallback(async (token: string) => {
    const result = await authApi.verifyEmail(token);
    return result as { message: string; accessToken?: string; refreshToken?: string; user?: User };
  }, []);

  const logout = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      try {
        await authApi.logout(token);
      } catch {
        // Ignore — clear locally regardless
      }
    }
    clearAuth();
  }, [clearAuth]);

  const forgotPassword = useCallback(async (email: string) => {
    const result = await authApi.forgotPassword({ email });
    return result as { message: string };
  }, []);

  const resetPassword = useCallback(async (token: string, newPassword: string) => {
    const result = await authApi.resetPassword({ token, newPassword });
    return result as { message: string };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        isLoading,
        login,
        loginWithTokens,
        register,
        verifyEmail,
        logout,
        forgotPassword,
        resetPassword,
        refreshUser,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
