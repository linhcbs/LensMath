export const getApiUrl = (): string => {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }
  if (typeof window !== 'undefined') {
    // In local dev without proxy (port 3000), fallback to backend at port 4000
    if (window.location.port === '3000' && window.location.hostname === 'localhost') {
      return 'http://localhost:4000/api';
    }
    // In production, use relative path '/api' handled by Nginx reverse proxy
    return '/api';
  }
  return 'http://localhost:4000/api';
};

const API_URL = getApiUrl();

interface ApiOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  token?: string;
  _isRetry?: boolean;
}

let refreshPromise: Promise<string | null> | null = null;

async function performTokenRefresh(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  const refreshToken = localStorage.getItem('lensmath_refresh_token');
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const baseUrl = getApiUrl();
        const refreshRes = await fetch(`${baseUrl}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });
        if (!refreshRes.ok) {
          throw new Error('Refresh token invalid');
        }
        const data = await refreshRes.json();
        if (data.accessToken) {
          localStorage.setItem('lensmath_access_token', data.accessToken);
          if (data.refreshToken) {
            localStorage.setItem('lensmath_refresh_token', data.refreshToken);
          }
          window.dispatchEvent(
            new CustomEvent('lensmath_auth_updated', {
              detail: { accessToken: data.accessToken, refreshToken: data.refreshToken },
            }),
          );
          return data.accessToken as string;
        }
        return null;
      } catch (err) {
        localStorage.removeItem('lensmath_access_token');
        localStorage.removeItem('lensmath_refresh_token');
        window.dispatchEvent(new CustomEvent('lensmath_auth_cleared'));
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

async function apiFetch<T = unknown>(endpoint: string, options: ApiOptions = {}): Promise<T> {
  const { method = 'GET', body, headers = {}, token, _isRetry = false } = options;

  const fetchHeaders: Record<string, string> = {
    ...headers,
  };

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  if (!isFormData) {
    fetchHeaders['Content-Type'] = 'application/json';
  }

  // Use provided token or fallback to localStorage token if available in browser
  const effectiveToken =
    token || (typeof window !== 'undefined' ? localStorage.getItem('lensmath_access_token') || undefined : undefined);

  if (effectiveToken) {
    fetchHeaders['Authorization'] = `Bearer ${effectiveToken}`;
  }

  const baseUrl = getApiUrl();
  let res: Response;
  try {
    res = await fetch(`${baseUrl}${endpoint}`, {
      method,
      headers: fetchHeaders,
      body: isFormData ? (body as any) : (body ? JSON.stringify(body) : undefined),
    });
  } catch (netErr: any) {
    throw new ApiError(netErr?.message || 'Không thể kết nối đến máy chủ', 0, netErr);
  }

  let data: any;
  try {
    data = await res.json();
  } catch {
    data = {};
  }

  if (!res.ok) {
    // If 401 Unauthorized, automatically try refreshing token once and retry request
    if (res.status === 401 && !_isRetry && endpoint !== '/auth/refresh' && endpoint !== '/auth/login') {
      const newAccessToken = await performTokenRefresh();
      if (newAccessToken) {
        return apiFetch<T>(endpoint, {
          ...options,
          token: newAccessToken,
          _isRetry: true,
        });
      }
    }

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

export interface Post {
  id: string;
  title: string;
  slug: string;
  content: string;
  coverImageUrl: string | null;
  mediaUrls: string[];
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  locale: string;
  viewCount: number;
  authorId: string;
  author: {
    id: string;
    username: string;
    displayName?: string | null;
    avatarUrl: string | null;
    bio?: string | null;
    creditPoints?: number;
    role?: string;
  };
  tags: Array<{ id: string; name: string }>;
  _count?: { comments: number };
  createdAt: string;
  updatedAt: string;
}

// Auth API
export const authApi = {
  register: (data: { username: string; email: string; password: string; captchaToken?: string }) =>
    apiFetch<{ message: string; userId?: string }>('/auth/register', { method: 'POST', body: data }),

  login: (data: { email: string; password: string; captchaToken?: string }) =>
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
      displayName: string | null;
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

// Posts API
export const postsApi = {
  create: (data: any, token: string) =>
    apiFetch<Post>('/posts', { method: 'POST', body: data, token }),

  update: (id: string, data: any, token: string) =>
    apiFetch<Post>(`/posts/${id}`, { method: 'PATCH', body: data, token }),

  delete: (id: string, token: string) =>
    apiFetch<{ message: string }>(`/posts/${id}`, { method: 'DELETE', token }),

  get: (idOrSlug: string) =>
    apiFetch<Post>(`/posts/${idOrSlug}`),

  registerView: (id: string, token?: string) =>
    apiFetch<{ incremented: boolean; viewCount: number }>(`/posts/${id}/view`, { method: 'POST', token }),

  list: (params: {
    tag?: string | string[];
    tags?: string | string[];
    authorId?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
    sortBy?: 'date' | 'views' | 'comments';
  }) => {
    const searchParams = new URLSearchParams();
    const tagParam = params.tags || params.tag;
    if (tagParam) {
      const tagStr = Array.isArray(tagParam) ? tagParam.join(',') : tagParam;
      if (tagStr) searchParams.append('tags', tagStr);
    }
    if (params.authorId) searchParams.append('authorId', params.authorId);
    if (params.status) searchParams.append('status', params.status);
    if (params.search) searchParams.append('search', params.search);
    if (params.page) searchParams.append('page', params.page.toString());
    if (params.limit) searchParams.append('limit', params.limit.toString());
    if (params.sortBy) searchParams.append('sortBy', params.sortBy);

    return apiFetch<{ posts: Post[]; meta: { total: number; page: number; limit: number; totalPages: number } }>(
      `/posts?${searchParams.toString()}`,
    );
  },

  uploadFile: (file: File, token: string) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiFetch<{ url: string }>('/posts/upload', {
      method: 'POST',
      body: formData,
      token,
    });
  },
};

// ─── Comments ────────────────────────────────────────────────────────────────
export interface Comment {
  id: string;
  content: string;
  postId: string | null;
  parentCommentId: string | null;
  createdAt: string;
  updatedAt: string;
  author: { id: string; username: string; avatarUrl: string | null; creditPoints: number };
  upvotes: number;
  downvotes: number;
  myVote: 1 | -1 | null;
  replies: Comment[];
}

export const commentsApi = {
  list: (postId: string, token?: string) =>
    apiFetch<Comment[]>(`/comments?postId=${postId}`, { token }),

  create: (data: { content: string; postId: string; parentCommentId?: string }, token: string) =>
    apiFetch<Comment>('/comments', { method: 'POST', body: data, token }),

  delete: (id: string, token: string) =>
    apiFetch<{ id: string }>(`/comments/${id}`, { method: 'DELETE', token }),

  vote: (id: string, value: 1 | -1, token: string) =>
    apiFetch<{ voted: boolean; value: 1 | -1 | null }>(
      `/comments/${id}/vote`,
      { method: 'POST', body: { value }, token },
    ),
};

// ─── Users ───────────────────────────────────────────────────────────────────
export interface UserProfile {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  bio: string | null;
  creditPoints: number;
  role: string;
  createdAt: string;
  isEmailVerified?: boolean;
  badges: Array<{ badge: { id: string; name: string; description: string; iconUrl: string | null } }>;
  posts: Array<{ id: string; title: string; slug: string; createdAt: string; viewCount: number; _count: { comments: number } }>;
  questions: Array<{ id: string; title: string; slug: string; createdAt: string; _count: { answers: number } }>;
  answers: Array<{ id: string; content: string; isSolved: boolean; createdAt: string; question: { id: string; title: string; slug: string } }>;
}

export interface LeaderboardUser {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  bio: string | null;
  creditPoints: number;
  role: string;
  createdAt: string;
  _count?: {
    posts: number;
    comments: number;
  };
}

export const usersApi = {
  getLeaderboard: () => apiFetch<LeaderboardUser[]>('/users/leaderboard'),

  getProfile: (username: string) => apiFetch<UserProfile>(`/users/${username}`),

  updateMe: (data: { displayName?: string; bio?: string }, token: string) =>
    apiFetch<{ id: string; username: string; displayName: string | null; avatarUrl: string | null; bio: string | null; creditPoints: number; role: string; email: string; isEmailVerified: boolean; createdAt: string }>(
      '/users/me',
      { method: 'PATCH', body: data, token },
    ),

  updateAvatar: (file: File, token: string) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiFetch<{ avatarUrl: string }>('/users/me/avatar', {
      method: 'PATCH',
      body: formData,
      token,
    });
  },

  changePassword: (data: { currentPassword: string; newPassword: string }, token: string) =>
    apiFetch<{ message: string }>('/users/me/password', {
      method: 'PATCH',
      body: data,
      token,
    }),
};

// ─── Reports ─────────────────────────────────────────────────────────────────
export interface CreateReportData {
  reason: string;
  details?: string;
  postId?: string;
  commentId?: string;
  reportedUserId?: string;
  questionId?: string;
  answerId?: string;
}

export interface ReportItem {
  id: string;
  reason: string;
  details: string | null;
  status: 'PENDING' | 'RESOLVED' | 'DISMISSED';
  adminNote: string | null;
  createdAt: string;
  resolvedAt: string | null;
  reporter: {
    id: string;
    username: string;
    displayName: string | null;
    avatarUrl: string | null;
    email: string;
  };
}

export interface GroupedReportEntity {
  targetType: 'post' | 'comment' | 'user';
  targetId: string;
  targetEntity: any;
  reports: ReportItem[];
  totalReports: number;
  pendingCount: number;
  resolvedCount: number;
  dismissedCount: number;
  overallStatus: 'PENDING' | 'RESOLVED' | 'DISMISSED';
  latestReportDate: string;
}

export interface GroupedReportsResponse {
  totalEntities: number;
  groups: GroupedReportEntity[];
  stats: {
    totalReports: number;
    pending: number;
    resolved: number;
    dismissed: number;
  };
}

export interface TopReportedUser {
  id: string;
  username: string;
  displayName: string | null;
  email: string;
  avatarUrl: string | null;
  creditPoints: number;
  role: string;
  isBanned: boolean;
  bannedUntil: string | null;
  banReason: string | null;
  createdAt: string;
  totalReports: number;
  pendingReports: number;
  resolvedReports: number;
  dismissedReports: number;
  postCount: number;
  commentCount: number;
}

export interface ResolveReportPayload {
  targetType: 'post' | 'comment' | 'user';
  targetId: string;
  reportIds?: string[];
  decision: 'AGREE' | 'DISAGREE';
  penalty?: {
    banDuration?: '1d' | '3d' | '7d' | '10d' | '30d' | 'permanent' | 'none';
    deductCredits?: number;
    deleteContent?: boolean;
  };
  adminNote?: string;
}

export interface UserPenaltyPayload {
  userId: string;
  action: 'BAN' | 'UNBAN' | 'ADJUST_CREDITS';
  banDuration?: '1d' | '3d' | '7d' | '10d' | '30d' | 'permanent';
  creditPointsDiff?: number;
  reason?: string;
}

export const reportsApi = {
  create: (data: CreateReportData, token: string) =>
    apiFetch<{ message: string; report: any }>('/reports', { method: 'POST', body: data, token }),

  getGrouped: (params: { status?: string; type?: string; search?: string } = {}, token: string) => {
    const qs = new URLSearchParams();
    if (params.status) qs.append('status', params.status);
    if (params.type) qs.append('type', params.type);
    if (params.search) qs.append('search', params.search);
    return apiFetch<GroupedReportsResponse>(`/reports/grouped?${qs.toString()}`, { token });
  },

  getTopUsers: (token: string) =>
    apiFetch<TopReportedUser[]>('/reports/top-users', { token }),

  resolve: (data: ResolveReportPayload, token: string) =>
    apiFetch<{ success: boolean; message: string; affectedReports: number }>('/reports/resolve', {
      method: 'POST',
      body: data,
      token,
    }),

  handleUserPenalty: (data: UserPenaltyPayload, token: string) =>
    apiFetch<{ success: boolean; message: string }>('/reports/user-penalty', {
      method: 'POST',
      body: data,
      token,
    }),
};

// ─── Notifications ───────────────────────────────────────────────────────────
export interface AppNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  userId: string;
  senderId: string | null;
  entityId: string | null;
  entityType: string | null;
  createdAt: string;
}

export const notificationsApi = {
  list: (token: string) =>
    apiFetch<{ notifications: AppNotification[]; unreadCount: number }>('/notifications', { token }),

  markAsRead: (id: string, token: string) =>
    apiFetch<{ count: number }>(`/notifications/${id}/read`, { method: 'PATCH', token }),

  markAllAsRead: (token: string) =>
    apiFetch<{ count: number }>('/notifications/read-all', { method: 'PATCH', token }),
};

export default apiFetch;

