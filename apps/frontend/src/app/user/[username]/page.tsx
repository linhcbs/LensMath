'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { usersApi, UserProfile } from '@/lib/api';
import { AppHeader } from '@/components/AppHeader';
import { AppFooter } from '@/components/AppFooter';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import ReportModal from '@/components/ReportModal';
import { CreditBadge } from '@/lib/badges';
import { User, Medal, Star, FileText, MessageSquare, HelpCircle, Flag } from 'lucide-react';

function formatDate(dateStr: string) {
  try {
    return new Date(dateStr).toLocaleDateString('vi-VN');
  } catch {
    return dateStr;
  }
}

function formatMemberSince(dateStr: string) {
  try {
    return new Date(dateStr).toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

export default function UserProfilePage() {
  const { username } = useParams();
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'posts' | 'questions' | 'answers'>('posts');
  const [isReportOpen, setIsReportOpen] = useState(false);

  useEffect(() => {
    if (typeof username === 'string') {
      usersApi.getProfile(username).then((data) => {
        setProfile(data);
        setLoading(false);
      }).catch((err) => {
        console.error(err);
        setLoading(false);
      });
    }
  }, [username]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--surface)] flex flex-col">
        <AppHeader />
        <div className="flex-1 flex justify-center items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[var(--primary)]"></div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-[var(--surface)] flex flex-col">
        <AppHeader />
        <div className="flex-1 flex justify-center items-center text-center">
          <div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">Không tìm thấy người dùng</h1>
            <Link href="/" className="text-[var(--info)] mt-4 inline-block hover:underline">Về trang chủ</Link>
          </div>
        </div>
      </div>
    );
  }

  const isSelf = user?.id === profile.id;

  return (
    <div className="min-h-screen bg-[var(--surface)] flex flex-col">
      <AppHeader />

      <main className="flex-1 container mx-auto px-4 py-8 max-w-5xl">
        {/* Profile Header */}
        <div className="bg-white rounded-2xl shadow-sm border border-[var(--border)] p-6 md:p-8 flex flex-col md:flex-row items-center md:items-start gap-6 relative">
          <div className="w-24 h-24 md:w-32 md:h-32 rounded-full overflow-hidden bg-gray-100 border-4 border-[var(--surface)] flex-shrink-0">
            {profile.avatarUrl ? (
              <img src={profile.avatarUrl} alt={profile.username} className="w-full h-full object-cover" />
            ) : (
              <User className="w-full h-full text-gray-400 p-4" />
            )}
          </div>

          <div className="flex-1 text-center md:text-left">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h1 className="text-3xl font-bold font-lora text-[var(--primary)]">
                  {profile.displayName || profile.username}
                </h1>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <p className="text-xs text-[var(--accent-dark)] font-mono">@{profile.username}</p>
                  <CreditBadge creditPoints={profile.creditPoints} size="xs" />
                </div>
              </div>

              {!isSelf && user && (
                <button
                  onClick={() => setIsReportOpen(true)}
                  className="self-center sm:self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors"
                  title="Báo cáo người dùng này"
                >
                  <Flag size={13} />
                  <span>Báo cáo</span>
                </button>
              )}
            </div>

            <p className="text-[var(--text-secondary)] mt-1.5 text-sm">
              Thành viên từ {formatMemberSince(profile.createdAt)}
            </p>
            {profile.bio && <p className="text-[var(--text-primary)] mt-3 whitespace-pre-line text-sm">{profile.bio}</p>}
          </div>

          {/* Gamification Stats */}
          <div className="bg-[var(--surface)] rounded-xl p-4 min-w-[180px] text-center border border-[var(--border)] flex flex-col items-center">
            <div className="flex items-center justify-center gap-2 text-[var(--accent-dark)] mb-1">
              <Star className="w-5 h-5 fill-current" />
              <span className="text-2xl font-bold font-mono">{profile.creditPoints}</span>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] font-semibold uppercase tracking-wider mb-2">Credit Points</p>
            <CreditBadge creditPoints={profile.creditPoints} size="xs" />
          </div>
        </div>

        {/* Report Modal */}
        <ReportModal
          isOpen={isReportOpen}
          onClose={() => setIsReportOpen(false)}
          entityType="user"
          entityId={profile.id}
          targetTitle={`Tài khoản người dùng @${profile.username}`}
        />

        {/* Badges Section */}
        {profile.badges.length > 0 && (
          <div className="mt-8">
            <h2 className="text-xl font-bold text-[var(--text-primary)] mb-4 flex items-center gap-2">
              <Medal className="w-5 h-5 text-[var(--accent)]" /> Huy hiệu đã nhận
            </h2>
            <div className="flex flex-wrap gap-4">
              {profile.badges.map((b) => (
                <div key={b.badge.id} className="bg-white border border-[var(--accent-light)] rounded-lg p-3 flex items-center gap-3 shadow-sm hover:shadow transition-shadow">
                  {b.badge.iconUrl ? (
                    <img src={b.badge.iconUrl} alt={b.badge.name} className="w-10 h-10 object-contain" />
                  ) : (
                    <Medal className="w-10 h-10 text-[var(--accent)]" />
                  )}
                  <div>
                    <h3 className="font-bold text-[var(--text-primary)] text-sm">{b.badge.name}</h3>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">{b.badge.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Content Tabs */}
        <div className="mt-12">
          <div className="flex border-b border-[var(--border)] gap-6">
            <button
              onClick={() => setActiveTab('posts')}
              className={`pb-3 font-medium flex items-center gap-2 transition-colors ${activeTab === 'posts' ? 'border-b-2 border-[var(--primary)] text-[var(--primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
            >
              <FileText className="w-4 h-4" />
              Bài viết ({profile.posts.length})
            </button>
            <button
              onClick={() => setActiveTab('questions')}
              className={`pb-3 font-medium flex items-center gap-2 transition-colors ${activeTab === 'questions' ? 'border-b-2 border-[var(--primary)] text-[var(--primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
            >
              <HelpCircle className="w-4 h-4" />
              Câu hỏi ({profile.questions.length})
            </button>
            <button
              onClick={() => setActiveTab('answers')}
              className={`pb-3 font-medium flex items-center gap-2 transition-colors ${activeTab === 'answers' ? 'border-b-2 border-[var(--primary)] text-[var(--primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
            >
              <MessageSquare className="w-4 h-4" />
              Câu trả lời ({profile.answers.length})
            </button>
          </div>

          <div className="mt-6">
            {activeTab === 'posts' && (
              <div className="space-y-4">
                {profile.posts.length === 0 ? (
                  <p className="text-[var(--text-muted)] italic">Chưa có bài viết nào.</p>
                ) : (
                  profile.posts.map(post => (
                    <Link key={post.id} href={`/blog/${post.slug}`} className="block bg-white p-5 rounded-xl border border-[var(--border)] hover:border-[var(--primary-light)] transition-colors group">
                      <h3 className="text-lg font-bold text-[var(--primary)] group-hover:text-[var(--info)] transition-colors">{post.title}</h3>
                      <div className="flex gap-4 mt-2 text-sm text-[var(--text-secondary)]">
                        <span>{formatDate(post.createdAt)}</span>
                        <span>{post.viewCount} lượt xem</span>
                        <span>{post._count?.comments || 0} bình luận</span>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            )}

            {activeTab === 'questions' && (
              <div className="space-y-4">
                {profile.questions.length === 0 ? (
                  <p className="text-[var(--text-muted)] italic">Chưa có câu hỏi nào.</p>
                ) : (
                  profile.questions.map(q => (
                    <div key={q.id} className="block bg-white p-5 rounded-xl border border-[var(--border)]">
                      <h3 className="text-lg font-bold text-[var(--primary)]">{q.title}</h3>
                      <div className="flex gap-4 mt-2 text-sm text-[var(--text-secondary)]">
                        <span>{formatDate(q.createdAt)}</span>
                        <span>{q._count.answers} câu trả lời</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'answers' && (
              <div className="space-y-4">
                {profile.answers.length === 0 ? (
                  <p className="text-[var(--text-muted)] italic">Chưa có câu trả lời nào.</p>
                ) : (
                  profile.answers.map(a => (
                    <div key={a.id} className={`block bg-white p-5 rounded-xl border ${a.isSolved ? 'border-[var(--success)] bg-green-50' : 'border-[var(--border)]'}`}>
                      <div className="text-sm text-[var(--text-secondary)] mb-2">
                        Trả lời cho: <span className="font-semibold text-[var(--primary)]">{a.question.title}</span>
                      </div>
                      <p className="text-[var(--text-primary)] line-clamp-3">{a.content}</p>
                      <div className="flex gap-4 mt-3 text-sm text-[var(--text-secondary)]">
                        <span>{formatDate(a.createdAt)}</span>
                        {a.isSolved && <span className="text-[var(--success)] font-bold flex items-center gap-1"><Star className="w-4 h-4" /> Đã được giải quyết</span>}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      <AppFooter />
    </div>
  );
}
