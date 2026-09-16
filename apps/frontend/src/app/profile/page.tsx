'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { usersApi, UserProfile } from '@/lib/api';
import { AppHeader } from '@/components/AppHeader';
import { AppFooter } from '@/components/AppFooter';
import Link from 'next/link';
import { CreditBadge, getCreditBadge } from '@/lib/badges';
import {
  User, Medal, Star, FileText, MessageSquare, HelpCircle,
  Camera, Save, Eye, EyeOff, Lock, Edit3, CheckCircle2,
  AlertCircle, Shield, AtSign, Mail, Calendar, Award, Sparkles,
} from 'lucide-react';

function formatDate(dateStr: string) {
  try { return new Date(dateStr).toLocaleDateString('vi-VN'); } catch { return dateStr; }
}
function formatMemberSince(dateStr: string) {
  try { return new Date(dateStr).toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' }); } catch { return dateStr; }
}

// ─── Toast notification ───────────────────────────────────────────────────────
function Toast({ message, type }: { message: string; type: 'success' | 'error' }) {
  return (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-2xl border text-sm font-medium animate-slide-up ${type === 'success'
        ? 'bg-white border-[var(--success)] text-[var(--success)]'
        : 'bg-white border-[var(--error)] text-[var(--error)]'
      }`}>
      {type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
      {message}
    </div>
  );
}

export default function PrivateProfilePage() {
  const { user, accessToken, isLoading, refreshUser, updateUser } = useAuth();
  const router = useRouter();

  // ─── Profile data from API ───────────────────────────────────────────────────
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'posts' | 'questions' | 'answers'>('posts');

  // ─── Edit profile state ──────────────────────────────────────────────────────
  const [editingProfile, setEditingProfile] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // ─── Avatar upload ───────────────────────────────────────────────────────────
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // ─── Password change ─────────────────────────────────────────────────────────
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  // ─── Toast ───────────────────────────────────────────────────────────────────
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  function showToast(message: string, type: 'success' | 'error') {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }

  // ─── Auth redirect ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/auth/login');
    }
  }, [isLoading, user, router]);

  // ─── Load full profile ───────────────────────────────────────────────────────
  useEffect(() => {
    if (user) {
      usersApi.getProfile(user.username).then(data => {
        setProfile(data);
        setDisplayName(data.displayName || '');
        setBio(data.bio || '');
        setProfileLoading(false);
      }).catch(() => setProfileLoading(false));
    }
  }, [user]);

  // ─── Handlers ────────────────────────────────────────────────────────────────

  async function handleSaveProfile() {
    if (!accessToken) return;
    setSavingProfile(true);
    try {
      const updated = await usersApi.updateMe({ displayName, bio }, accessToken);
      updateUser({ displayName: updated.displayName, avatarUrl: updated.avatarUrl });
      setProfile(prev => prev ? { ...prev, displayName: updated.displayName, bio: updated.bio } : prev);
      setBio(updated.bio || '');
      setEditingProfile(false);
      showToast('Cập nhật thông tin thành công!', 'success');
    } catch {
      showToast('Lỗi khi cập nhật thông tin. Vui lòng thử lại.', 'error');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !accessToken) return;
    if (!file.type.startsWith('image/')) {
      showToast('Vui lòng chọn file ảnh.', 'error');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      showToast('Ảnh không được vượt quá 3MB.', 'error');
      return;
    }
    setUploadingAvatar(true);
    try {
      const result = await usersApi.updateAvatar(file, accessToken);
      updateUser({ avatarUrl: result.avatarUrl });
      setProfile(prev => prev ? { ...prev, avatarUrl: result.avatarUrl } : prev);
      showToast('Cập nhật avatar thành công!', 'success');
    } catch {
      showToast('Lỗi khi upload ảnh. Vui lòng thử lại.', 'error');
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    }
  }

  async function handleChangePassword() {
    if (!accessToken) return;
    if (newPassword !== confirmPassword) {
      showToast('Mật khẩu xác nhận không khớp.', 'error');
      return;
    }
    if (newPassword.length < 6) {
      showToast('Mật khẩu mới phải có ít nhất 6 ký tự.', 'error');
      return;
    }
    setChangingPassword(true);
    try {
      await usersApi.changePassword({ currentPassword, newPassword }, accessToken);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Đổi mật khẩu thành công!', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Mật khẩu hiện tại không chính xác.', 'error');
    } finally {
      setChangingPassword(false);
    }
  }

  // ─── Loading states ──────────────────────────────────────────────────────────
  if (isLoading || profileLoading) {
    return (
      <div className="min-h-screen bg-[var(--surface)] flex flex-col">
        <AppHeader />
        <div className="flex-1 flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[var(--primary)]" />
        </div>
      </div>
    );
  }

  if (!user || !profile) return null;

  const displayedName = profile.displayName || profile.username;
  const totalStats = {
    posts: profile.posts.length,
    questions: profile.questions.length,
    answers: profile.answers.length,
    badges: profile.badges.length,
  };

  return (
    <div className="min-h-screen bg-[var(--surface)] flex flex-col">
      <AppHeader />

      {/* Toast */}
      {toast && <Toast message={toast.message} type={toast.type} />}

      {/* Hidden file input */}
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleAvatarChange}
      />

      <main className="flex-1 container mx-auto px-4 py-8 max-w-5xl space-y-8">

        {/* ─── Hero Profile Card ─────────────────────────────────────────────── */}
        <div className="relative bg-white rounded-2xl shadow-sm border border-[var(--border)] overflow-hidden">
          {/* Banner gradient */}
          <div className="h-28 bg-gradient-to-br from-[var(--primary)] via-[#2B3D5E] to-[#1a2e50]" />

          <div className="px-6 pb-6 mt-3">
            {/* Avatar floating over banner */}
            <div className="relative -mt-14 mb-4 flex justify-between items-end">
              <div className="relative group">
                <div className="w-24 h-24 rounded-full border-4 border-white bg-[var(--surface)] overflow-hidden shadow-md">
                  {profile.avatarUrl ? (
                    <img src={profile.avatarUrl} alt={displayedName} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-[#E8B84B]/20">
                      <User className="w-10 h-10 text-[var(--accent)]" />
                    </div>
                  )}
                </div>
                {/* Upload overlay */}
                <button
                  onClick={() => avatarInputRef.current?.click()}
                  disabled={uploadingAvatar}
                  className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  title="Thay đổi ảnh đại diện"
                >
                  {uploadingAvatar ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Camera className="w-6 h-6 text-white" />
                  )}
                </button>
              </div>

              {/* Edit profile button */}
              <button
                onClick={() => setEditingProfile(!editingProfile)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg border border-[var(--border)] text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--primary)] hover:border-[var(--primary)] transition-colors"
              >
                <Edit3 className="w-4 h-4" />
                {editingProfile ? 'Huỷ chỉnh sửa' : 'Chỉnh sửa trang cá nhân'}
              </button>
            </div>

            {/* Names and info */}
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold font-lora text-[var(--text-primary)]">
                  {profile.displayName || profile.username}
                </h1>
                <div className="flex items-center gap-1.5 text-[var(--text-secondary)] text-sm mt-0.5 flex-wrap">
                  <AtSign className="w-3.5 h-3.5" />
                  <span>{profile.username}</span>
                  <span className="mx-1 text-[var(--border)]">·</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${profile.role === 'ADMIN'
                      ? 'bg-red-100 text-red-600'
                      : 'bg-[var(--primary)]/10 text-[var(--primary)]'
                    }`}>
                    {profile.role}
                  </span>
                  <span className="mx-1 text-[var(--border)]">·</span>
                  <CreditBadge creditPoints={profile.creditPoints} size="xs" />
                </div>
                {profile.bio && (
                  <p className="text-[var(--text-primary)] mt-3 text-sm max-w-lg">{profile.bio}</p>
                )}
                <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-[var(--text-muted)]">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    Tham gia {formatMemberSince(profile.createdAt)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5" />
                    {user.email}
                    {profile.isEmailVerified ? (
                      <span className="text-[var(--success)] font-semibold ml-0.5">✓ Đã xác thực</span>
                    ) : (
                      <span className="text-[var(--warning)] ml-0.5">Chưa xác thực</span>
                    )}
                  </span>
                </div>
              </div>

              {/* Credit Points */}
              <div className="flex-shrink-0 bg-gradient-to-br from-[#E8B84B]/10 to-[#C99A2E]/5 border border-[var(--accent-light)] rounded-xl p-4 text-center min-w-[160px] flex flex-col items-center">
                <div className="flex items-center justify-center gap-1.5 text-[var(--accent-dark)] mb-1">
                  <Star className="w-5 h-5 fill-current" />
                  <span className="text-2xl font-bold font-mono">{profile.creditPoints}</span>
                </div>
                <p className="text-[11px] text-[var(--text-secondary)] font-semibold uppercase tracking-wide mb-1.5">Credit Points</p>
                <CreditBadge creditPoints={profile.creditPoints} size="xs" />
              </div>
            </div>

            {/* Activity stats bar */}
            <div className="flex flex-wrap gap-6 mt-5 pt-5 border-t border-[var(--border)]">
              {[
                { label: 'Bài viết', value: totalStats.posts, icon: FileText },
                { label: 'Câu hỏi', value: totalStats.questions, icon: HelpCircle },
                { label: 'Câu trả lời', value: totalStats.answers, icon: MessageSquare },
                { label: 'Huy hiệu', value: totalStats.badges, icon: Award },
              ].map(({ label, value, icon: Icon }) => (
                <div key={label} className="flex items-center gap-2">
                  <Icon className="w-4 h-4 text-[var(--text-muted)]" />
                  <span className="text-sm">
                    <strong className="text-[var(--text-primary)]">{value}</strong>{' '}
                    <span className="text-[var(--text-muted)]">{label}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ─── Edit Profile Form (expandable) ───────────────────────────────── */}
        {editingProfile && (
          <div className="bg-white rounded-2xl shadow-sm border border-[var(--border)] p-6 space-y-5">
            <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-[var(--primary)]" /> Chỉnh sửa thông tin
            </h2>

            <div className="grid md:grid-cols-2 gap-5">
              {/* Display Name */}
              <div>
                <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
                  Tên hiển thị
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  placeholder={profile.username}
                  maxLength={60}
                  className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--primary)] text-sm transition-colors"
                />
                <p className="text-xs text-[var(--text-muted)] mt-1">Hiển thị thay cho username trên toàn hệ thống</p>
              </div>

              {/* Username (readonly) */}
              <div>
                <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
                  Username <span className="text-[var(--text-muted)] font-normal">(không thể thay đổi)</span>
                </label>
                <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)]/50 text-[var(--text-muted)] text-sm">
                  <AtSign className="w-4 h-4 shrink-0" />
                  {profile.username}
                </div>
              </div>
            </div>

            {/* Bio */}
            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
                Tiểu sử
              </label>
              <textarea
                value={bio}
                onChange={e => setBio(e.target.value)}
                placeholder="Viết vài điều về bản thân bạn..."
                maxLength={300}
                rows={3}
                className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--primary)] text-sm resize-none transition-colors"
              />
              <p className="text-xs text-[var(--text-muted)] mt-1">{bio.length}/300 ký tự</p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleSaveProfile}
                disabled={savingProfile}
                className="flex items-center gap-2 px-5 py-2.5 bg-[var(--primary)] text-white rounded-lg text-sm font-semibold hover:bg-[var(--primary-dark)] transition-colors disabled:opacity-60"
              >
                {savingProfile ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Lưu thay đổi
              </button>
              <button
                onClick={() => { setEditingProfile(false); setDisplayName(profile.displayName || ''); setBio(profile.bio || ''); }}
                className="px-5 py-2.5 rounded-lg border border-[var(--border)] text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                Huỷ
              </button>
            </div>
          </div>
        )}

        {/* ─── Badges ───────────────────────────────────────────────────────── */}
        {profile.badges.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-[var(--border)] p-6">
            <h2 className="text-lg font-bold text-[var(--text-primary)] mb-4 flex items-center gap-2">
              <Medal className="w-5 h-5 text-[var(--accent)]" /> Huy hiệu đã nhận
            </h2>
            <div className="flex flex-wrap gap-3">
              {profile.badges.map((b) => (
                <div key={b.badge.id} className="flex items-center gap-3 bg-[var(--surface)] border border-[var(--accent-light)] rounded-lg px-3 py-2.5 hover:shadow-sm transition-shadow">
                  {b.badge.iconUrl
                    ? <img src={b.badge.iconUrl} alt={b.badge.name} className="w-9 h-9 object-contain" />
                    : <Medal className="w-9 h-9 text-[var(--accent)]" />
                  }
                  <div>
                    <p className="font-bold text-[var(--text-primary)] text-sm">{b.badge.name}</p>
                    <p className="text-xs text-[var(--text-muted)]">{b.badge.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ─── Change Password ───────────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl shadow-sm border border-[var(--border)] p-6">
          <h2 className="text-lg font-bold text-[var(--text-primary)] mb-5 flex items-center gap-2">
            <Lock className="w-5 h-5 text-[var(--primary)]" /> Đổi mật khẩu
          </h2>
          <div className="space-y-4 max-w-md">
            {/* Current password */}
            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">Mật khẩu hiện tại</label>
              <div className="relative">
                <input
                  type={showCurrentPw ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={e => setCurrentPassword(e.target.value)}
                  className="w-full px-4 py-2.5 pr-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-sm focus:outline-none focus:border-[var(--primary)] transition-colors"
                  placeholder="••••••••"
                />
                <button type="button" onClick={() => setShowCurrentPw(p => !p)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]">
                  {showCurrentPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            {/* New password */}
            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">Mật khẩu mới</label>
              <div className="relative">
                <input
                  type={showNewPw ? 'text' : 'password'}
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  className="w-full px-4 py-2.5 pr-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-sm focus:outline-none focus:border-[var(--primary)] transition-colors"
                  placeholder="Tối thiểu 6 ký tự"
                />
                <button type="button" onClick={() => setShowNewPw(p => !p)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]">
                  {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {/* Password strength indicator */}
              {newPassword && (
                <div className="mt-2 space-y-1">
                  <div className="flex gap-1">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${i < (newPassword.length >= 12 ? 4 : newPassword.length >= 8 ? 3 : newPassword.length >= 6 ? 2 : 1)
                          ? (newPassword.length >= 12 ? 'bg-[var(--success)]' : newPassword.length >= 8 ? 'bg-[var(--warning)]' : 'bg-[var(--error)]')
                          : 'bg-[var(--border)]'
                        }`} />
                    ))}
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">
                    {newPassword.length < 6 ? 'Quá ngắn' : newPassword.length < 8 ? 'Yếu' : newPassword.length < 12 ? 'Trung bình' : 'Mạnh'}
                  </p>
                </div>
              )}
            </div>
            {/* Confirm password */}
            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">Xác nhận mật khẩu mới</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                className={`w-full px-4 py-2.5 rounded-lg border text-sm focus:outline-none transition-colors bg-[var(--surface)] ${confirmPassword && confirmPassword !== newPassword
                    ? 'border-[var(--error)] focus:border-[var(--error)]'
                    : 'border-[var(--border)] focus:border-[var(--primary)]'
                  }`}
                placeholder="Nhập lại mật khẩu mới"
              />
              {confirmPassword && confirmPassword !== newPassword && (
                <p className="text-xs text-[var(--error)] mt-1">Mật khẩu không khớp</p>
              )}
            </div>
            <button
              onClick={handleChangePassword}
              disabled={changingPassword || !currentPassword || !newPassword || !confirmPassword}
              className="flex items-center gap-2 px-5 py-2.5 bg-[var(--primary)] text-white rounded-lg text-sm font-semibold hover:bg-[var(--primary-dark)] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {changingPassword ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Shield className="w-4 h-4" />
              )}
              Cập nhật mật khẩu
            </button>
          </div>
        </div>

        {/* ─── Activity Tabs ─────────────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl shadow-sm border border-[var(--border)] p-6">
          <h2 className="text-lg font-bold text-[var(--text-primary)] mb-5">Hoạt động của tôi</h2>
          <div className="flex border-b border-[var(--border)] gap-6 mb-6">
            {([
              { key: 'posts', label: 'Bài viết', count: profile.posts.length, icon: FileText },
              { key: 'questions', label: 'Câu hỏi', count: profile.questions.length, icon: HelpCircle },
              { key: 'answers', label: 'Câu trả lời', count: profile.answers.length, icon: MessageSquare },
            ] as const).map(({ key, label, count, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`pb-3 font-medium flex items-center gap-1.5 text-sm transition-colors ${activeTab === key
                    ? 'border-b-2 border-[var(--primary)] text-[var(--primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
              >
                <Icon className="w-4 h-4" />
                {label}
                <span className={`text-xs px-1.5 py-0.5 rounded-full ml-0.5 ${activeTab === key ? 'bg-[var(--primary)]/10 text-[var(--primary)]' : 'bg-[var(--border)] text-[var(--text-muted)]'
                  }`}>{count}</span>
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {activeTab === 'posts' && (
              profile.posts.length === 0
                ? <p className="text-[var(--text-muted)] italic text-sm">Chưa có bài viết nào.</p>
                : profile.posts.map(post => (
                  <Link key={post.id} href={`/blog/${post.slug}`} className="block p-4 rounded-xl border border-[var(--border)] hover:border-[var(--primary-light)] hover:shadow-sm transition-all group">
                    <h3 className="font-semibold text-[var(--primary)] group-hover:text-[var(--info)] transition-colors">{post.title}</h3>
                    <div className="flex gap-4 mt-1.5 text-xs text-[var(--text-muted)]">
                      <span>{formatDate(post.createdAt)}</span>
                      <span>{post.viewCount} lượt xem</span>
                      <span>{post._count?.comments || 0} bình luận</span>
                    </div>
                  </Link>
                ))
            )}
            {activeTab === 'questions' && (
              profile.questions.length === 0
                ? <p className="text-[var(--text-muted)] italic text-sm">Chưa có câu hỏi nào.</p>
                : profile.questions.map(q => (
                  <div key={q.id} className="p-4 rounded-xl border border-[var(--border)]">
                    <h3 className="font-semibold text-[var(--primary)]">{q.title}</h3>
                    <div className="flex gap-4 mt-1.5 text-xs text-[var(--text-muted)]">
                      <span>{formatDate(q.createdAt)}</span>
                      <span>{q._count.answers} câu trả lời</span>
                    </div>
                  </div>
                ))
            )}
            {activeTab === 'answers' && (
              profile.answers.length === 0
                ? <p className="text-[var(--text-muted)] italic text-sm">Chưa có câu trả lời nào.</p>
                : profile.answers.map(a => (
                  <div key={a.id} className={`p-4 rounded-xl border ${a.isSolved ? 'border-[var(--success)] bg-green-50' : 'border-[var(--border)]'}`}>
                    <p className="text-xs text-[var(--text-muted)] mb-1">Trả lời cho: <span className="font-semibold text-[var(--primary)]">{a.question.title}</span></p>
                    <p className="text-sm text-[var(--text-primary)] line-clamp-2">{a.content}</p>
                    <div className="flex gap-4 mt-2 text-xs text-[var(--text-muted)]">
                      <span>{formatDate(a.createdAt)}</span>
                      {a.isSolved && <span className="text-[var(--success)] font-semibold flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Đã được giải quyết</span>}
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>

        {/* ─── Public Profile Link ───────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl shadow-sm border border-[var(--border)] p-5 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Eye className="w-4 h-4 text-[var(--text-muted)]" /> Trang công khai của bạn
            </h3>
            <p className="text-sm text-[var(--text-muted)] mt-0.5">Đây là trang hồ sơ người khác có thể thấy.</p>
          </div>
          <Link
            href={`/user/${profile.username}`}
            target="_blank"
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-[var(--border)] text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--primary)] hover:border-[var(--primary)] transition-colors"
          >
            Xem trang công khai ↗
          </Link>
        </div>

      </main>

      <AppFooter />

      <style jsx global>{`
        @keyframes slide-up {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .animate-slide-up { animation: slide-up 0.3s ease-out; }
      `}</style>
    </div>
  );
}
