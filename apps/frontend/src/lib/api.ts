const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

interface ApiOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  token?: string;
}

async function apiFetch<T = unknown>(endpoint: string, options: ApiOptions = {}): Promise<T> {
  const { method = 'GET', body, headers = {}, token } = options;

  const fetchHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...headers,
  };

  if (token) {
    fetchHeaders['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${endpoint}`, {
    method,
    headers: fetchHeaders,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json();

  if (!res.ok) {
    throw new ApiError(data.message || 'Something went wrong', res.status, data);
  }

  return data as T;
}

export class ApiError extends Error {
  status: number;
  data: unknown;
  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

// Auth API
export const authApi = {
  register: (data: { username: string; email: string; password: string }) =>
    apiFetch('/auth/register', { method: 'POST', body: data }),

  login: (data: { email: string; password: string }) =>
    apiFetch<{
      accessToken: string;
      refreshToken: string;
      user: { id: string; username: string; email: string; role: string; avatarUrl: string | null };
    }>('/auth/login', { method: 'POST', body: data }),

  forgotPassword: (data: { email: string }) =>
    apiFetch('/auth/forgot-password', { method: 'POST', body: data }),

  resetPassword: (data: { token: string; newPassword: string }) =>
    apiFetch('/auth/reset-password', { method: 'POST', body: data }),

  refresh: (refreshToken: string) =>
    apiFetch<{ accessToken: string; refreshToken: string }>('/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
    }),

  logout: (token: string) =>
    apiFetch('/auth/logout', { method: 'POST', token }),

  getProfile: (token: string) =>
    apiFetch<{
      id: string;
      username: string;
      email: string;
      role: string;
      avatarUrl: string | null;
      bio: string | null;
      creditPoints: number;
      isEmailVerified: boolean;
      createdAt: string;
    }>('/auth/profile', { token }),

  verifyEmail: (emailToken: string) =>
    apiFetch<{
      message: string;
      accessToken?: string;
      refreshToken?: string;
      user?: { id: string; username: string; email: string; role: string; avatarUrl: string | null };
    }>(`/auth/verify-email?token=${emailToken}`),
};

export default apiFetch;
