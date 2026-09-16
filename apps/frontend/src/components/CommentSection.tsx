'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { commentsApi, Comment, ApiError } from '@/lib/api';
import {
  ThumbsUp,
  ThumbsDown,
  Reply,
  Trash2,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Loader2,
  AlertCircle,
  Send,
  Star,
  Flag,
} from 'lucide-react';
import ReportModal from '@/components/ReportModal';
import { CreditBadge } from '@/lib/badges';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'vừa xong';
  if (mins < 60) return `${mins} phút trước`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} ngày trước`;
  return new Date(dateStr).toLocaleDateString('vi-VN');
}

// ─── Avatar ───────────────────────────────────────────────────────────────────

function Avatar({ user, size = 8 }: { user: { username: string; avatarUrl: string | null }; size?: number }) {
  const s = `w-${size} h-${size}`;
  return (
    <div
      className={`${s} rounded-full bg-[#1E2A45] text-white flex items-center justify-center font-bold text-xs overflow-hidden shrink-0 border border-[#E2E4EA]`}
      style={{ minWidth: size * 4, minHeight: size * 4 }}
    >
      {user.avatarUrl ? (
        <img src={user.avatarUrl} alt={user.username} className="w-full h-full object-cover" />
      ) : (
        <span style={{ fontSize: size * 1.6 }}>{user.username.substring(0, 2).toUpperCase()}</span>
      )}
    </div>
  );
}

// ─── CommentInput ─────────────────────────────────────────────────────────────

interface CommentInputProps {
  postId: string;
  parentCommentId?: string;
  placeholder?: string;
  onSubmit: (comment: Comment) => void;
  onCancel?: () => void;
  autoFocus?: boolean;
}

function CommentInput({ postId, parentCommentId, placeholder, onSubmit, onCancel, autoFocus }: CommentInputProps) {
  const { user, accessToken } = useAuth();
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !accessToken) return;
    setLoading(true);
    setError('');
    try {
      const created = await commentsApi.create(
        { content: text.trim(), postId, parentCommentId },
        accessToken,
      );
      onSubmit(created);
      setText('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể gửi bình luận');
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="flex items-center gap-3 p-4 bg-amber-50/70 border border-amber-200 rounded-xl text-sm text-[#5A6178]">
        <AlertCircle size={16} className="text-[#E8B84B] shrink-0" />
        <span>
          <Link href="/auth/login" className="text-[#E8B84B] font-bold hover:underline">Đăng nhập</Link>
          {' '}để bình luận và tham gia thảo luận.
        </span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-3 items-start">
      <Avatar user={user as any} size={8} />
      <div className="flex-1 space-y-2">
        <textarea
          autoFocus={autoFocus}
          rows={parentCommentId ? 2 : 3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholder ?? 'Viết bình luận của bạn...'}
          className="w-full px-4 py-3 text-sm border border-[#E2E4EA] rounded-xl bg-white focus:outline-none focus:border-[#E8B84B] focus:ring-2 focus:ring-[#E8B84B]/20 resize-none leading-relaxed transition-all placeholder-gray-400 text-[#1E2A45]"
          maxLength={2000}
        />
        {error && <p className="text-xs text-red-500">{error}</p>}
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-400">{text.length}/2000</span>
          <div className="flex gap-2">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#E2E4EA] text-[#5A6178] hover:bg-gray-50 transition-colors"
              >
                Hủy
              </button>
            )}
            <button
              type="submit"
              disabled={!text.trim() || loading}
              className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold rounded-lg bg-[#1E2A45] hover:bg-[#2A3A5C] text-white disabled:opacity-50 transition-colors"
            >
              {loading ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
              Gửi
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

// ─── VoteButtons ──────────────────────────────────────────────────────────────

interface VoteButtonsProps {
  commentId: string;
  upvotes: number;
  downvotes: number;
  myVote: 1 | -1 | null;
  onVoteChange: (id: string, newUpvotes: number, newDownvotes: number, newMyVote: 1 | -1 | null) => void;
}

function VoteButtons({ commentId, upvotes, downvotes, myVote, onVoteChange }: VoteButtonsProps) {
  const { user, accessToken } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleVote = async (value: 1 | -1) => {
    if (!accessToken || loading) return;
    setLoading(true);
    try {
      const result = await commentsApi.vote(commentId, value, accessToken);
      const prevUp = myVote === 1 ? 1 : 0;
      const prevDown = myVote === -1 ? 1 : 0;
      const newUp = result.voted && result.value === 1 ? upvotes - prevUp + 1 : upvotes - prevUp;
      const newDown = result.voted && result.value === -1 ? downvotes - prevDown + 1 : downvotes - prevDown;
      onVoteChange(commentId, newUp, newDown, result.voted ? result.value : null);
    } finally {
      setLoading(false);
    }
  };

  const score = (upvotes ?? 0) - (downvotes ?? 0);

  return (
    <div className="flex items-center gap-1">
      <button
        onClick={() => handleVote(1)}
        disabled={!user || loading}
        className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold transition-all ${
          myVote === 1
            ? 'bg-emerald-100 text-emerald-700 border border-emerald-300'
            : 'text-gray-500 hover:bg-gray-100 hover:text-emerald-600'
        } disabled:opacity-40`}
        title={user ? 'Upvote' : 'Đăng nhập để vote'}
      >
        <ThumbsUp size={12} />
        <span>{upvotes ?? 0}</span>
      </button>

      {score !== 0 && (
        <span className={`text-xs font-bold px-1 ${score > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
          {score > 0 ? `+${score}` : score}
        </span>
      )}

      <button
        onClick={() => handleVote(-1)}
        disabled={!user || loading}
        className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold transition-all ${
          myVote === -1
            ? 'bg-red-100 text-red-700 border border-red-300'
            : 'text-gray-500 hover:bg-gray-100 hover:text-red-600'
        } disabled:opacity-40`}
        title={user ? 'Downvote' : 'Đăng nhập để vote'}
      >
        <ThumbsDown size={12} />
        <span>{downvotes ?? 0}</span>
      </button>
    </div>
  );
}

// ─── SingleComment ────────────────────────────────────────────────────────────

interface SingleCommentProps {
  comment: Comment;
  postId: string;
  depth?: number;
  onDelete: (id: string) => void;
  onReplyAdded: (parentId: string, reply: Comment) => void;
  onVoteChange: (id: string, up: number, down: number, myVote: 1 | -1 | null) => void;
}

function SingleComment({ comment, postId, depth = 0, onDelete, onReplyAdded, onVoteChange }: SingleCommentProps) {
  const { user, accessToken } = useAuth();
  const [showReply, setShowReply] = useState(false);
  const [showReplies, setShowReplies] = useState(true);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);

  const canDelete = user && (user.id === comment.author.id || user.role === 'ADMIN');
  const isAuthor = user?.id === comment.author.id;

  const handleDelete = async () => {
    if (!accessToken || !window.confirm('Xoá bình luận này?')) return;
    setDeleteLoading(true);
    try {
      await commentsApi.delete(comment.id, accessToken);
      onDelete(comment.id);
    } finally {
      setDeleteLoading(false);
    }
  };

  // Indentation scales with depth (up to 5 levels: depth 0..4)
  const indentClass = depth === 0
    ? ''
    : depth === 1
    ? 'ml-3 pl-2.5 sm:ml-6 sm:pl-4 border-l-2 border-[#E2E4EA]'
    : depth === 2
    ? 'ml-2 pl-2 sm:ml-5 sm:pl-3.5 border-l-2 border-[#E2E4EA]'
    : depth === 3
    ? 'ml-2 pl-2 sm:ml-4 sm:pl-3 border-l-2 border-[#E8B84B]/40'
    : 'ml-1.5 pl-1.5 sm:ml-3 sm:pl-2.5 border-l-2 border-[#E8B84B]/60';

  return (
    <div className={`flex gap-2.5 sm:gap-3 ${indentClass}`}>
      <Avatar user={comment.author} size={depth === 0 ? 8 : depth <= 2 ? 7 : 6} />
      <div className="flex-1 min-w-0 space-y-1.5">
        {/* Header */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <Link href={`/user/${comment.author.username}`} className="text-sm font-bold text-[#1E2A45] hover:underline">
            {comment.author.username}
          </Link>
          <CreditBadge creditPoints={comment.author.creditPoints ?? 0} size="xs" />
          <span className="text-[11px] font-bold text-[#E8B84B] flex items-center gap-0.5 px-1.5 py-0.2 rounded-full bg-[#E8B84B]/10 border border-[#E8B84B]/20 font-mono" title="Credit Points">
            <Star size={9} className="fill-current" /> {comment.author.creditPoints ?? 0}
          </span>
          {isAuthor && (
            <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#E8B84B]/15 text-[#C99A2E] font-bold border border-[#E8B84B]/20">Bạn</span>
          )}
          <span className="text-xs text-gray-400">{timeAgo(comment.createdAt)}</span>
        </div>

        {/* Content */}
        <p className="text-sm text-[#3A4560] leading-relaxed whitespace-pre-wrap break-words">
          {comment.content}
        </p>

        {/* Actions */}
        <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap pt-0.5">
          <VoteButtons
            commentId={comment.id}
            upvotes={comment.upvotes}
            downvotes={comment.downvotes}
            myVote={comment.myVote}
            onVoteChange={onVoteChange}
          />

          {/* Allow reply up to depth < 4 (creating up to 5 nested levels: 0, 1, 2, 3, 4) */}
          {depth < 4 && (
            <button
              onClick={() => setShowReply((v) => !v)}
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold text-gray-500 hover:bg-gray-100 hover:text-[#1E2A45] transition-all"
            >
              <Reply size={12} />
              Trả lời
            </button>
          )}

          {canDelete && (
            <button
              onClick={handleDelete}
              disabled={deleteLoading}
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold text-gray-400 hover:bg-red-50 hover:text-red-600 transition-all"
            >
              {deleteLoading ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
              Xoá
            </button>
          )}

          {!isAuthor && user && (
            <button
              onClick={() => setIsReportOpen(true)}
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold text-gray-400 hover:bg-amber-50 hover:text-amber-600 transition-all"
              title="Báo cáo bình luận này"
            >
              <Flag size={12} />
              <span className="hidden sm:inline">Báo cáo</span>
            </button>
          )}

          {comment.replies && comment.replies.length > 0 && (
            <button
              onClick={() => setShowReplies((v) => !v)}
              className="flex items-center gap-1 text-xs font-semibold text-[#E8B84B] hover:text-[#C99A2E] transition-colors ml-auto"
            >
              {showReplies ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              {showReplies ? 'Ẩn' : 'Xem'} {comment.replies.length} phản hồi
            </button>
          )}
        </div>

        {/* Reply Input */}
        {showReply && (
          <div className="pt-2">
            <CommentInput
              postId={postId}
              parentCommentId={comment.id}
              placeholder={`Trả lời @${comment.author.username}...`}
              autoFocus
              onSubmit={(reply) => {
                onReplyAdded(comment.id, reply);
                setShowReply(false);
                setShowReplies(true);
              }}
              onCancel={() => setShowReply(false)}
            />
          </div>
        )}

        {/* Nested Replies */}
        {showReplies && comment.replies && comment.replies.length > 0 && (
          <div className="space-y-3 sm:space-y-4 pt-2">
            {comment.replies.map((reply) => (
              <SingleComment
                key={reply.id}
                comment={reply}
                postId={postId}
                depth={depth + 1}
                onDelete={onDelete}
                onReplyAdded={onReplyAdded}
                onVoteChange={onVoteChange}
              />
            ))}
          </div>
        )}
        {/* Report Modal */}
        <ReportModal
          isOpen={isReportOpen}
          onClose={() => setIsReportOpen(false)}
          entityType="comment"
          entityId={comment.id}
          targetTitle={`Bình luận của @${comment.author.username}: "${comment.content.slice(0, 50)}..."`}
        />
      </div>
    </div>
  );
}

// ─── CommentSection (exported) ────────────────────────────────────────────────

interface CommentSectionProps {
  postId: string;
}

export function CommentSection({ postId }: CommentSectionProps) {
  const { accessToken } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await commentsApi.list(postId, accessToken ?? undefined);
      setComments(data);
    } catch {
      setError('Không thể tải bình luận.');
    } finally {
      setLoading(false);
    }
  }, [postId, accessToken]);

  useEffect(() => { load(); }, [load]);

  // ── Recursive Mutators ─────────────────────────────────────────────────────
  const handleTopLevelAdded = (comment: Comment) => {
    setComments((prev) => [
      { ...comment, upvotes: 0, downvotes: 0, myVote: null, replies: [] },
      ...prev,
    ]);
  };

  const handleDelete = (deletedId: string) => {
    const removeRecursive = (list: Comment[]): Comment[] =>
      list
        .filter((c) => c.id !== deletedId)
        .map((c) => ({
          ...c,
          replies: removeRecursive(c.replies || []),
        }));
    setComments((prev) => removeRecursive(prev));
  };

  const handleReplyAdded = (parentId: string, reply: Comment) => {
    const addRecursive = (list: Comment[]): Comment[] =>
      list.map((c) => {
        if (c.id === parentId) {
          return {
            ...c,
            replies: [
              ...(c.replies || []),
              { ...reply, upvotes: 0, downvotes: 0, myVote: null, replies: [] },
            ],
          };
        }
        if (c.replies && c.replies.length > 0) {
          return {
            ...c,
            replies: addRecursive(c.replies),
          };
        }
        return c;
      });
    setComments((prev) => addRecursive(prev));
  };

  const handleVoteChange = (id: string, up: number, down: number, myVote: 1 | -1 | null) => {
    const update = (list: Comment[]): Comment[] =>
      list.map((c) => {
        if (c.id === id) return { ...c, upvotes: up, downvotes: down, myVote };
        if (c.replies && c.replies.length > 0) return { ...c, replies: update(c.replies) };
        return c;
      });
    setComments(update);
  };

  // Count total comments recursively across all 5 levels
  const countAllComments = (list: Comment[]): number =>
    list.reduce((acc, c) => acc + 1 + countAllComments(c.replies || []), 0);

  const totalCount = countAllComments(comments);

  return (
    <section className="bg-white border border-[#E2E4EA] rounded-2xl shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-[#E2E4EA] bg-[#FAF9F6] flex items-center gap-2">
        <MessageSquare size={18} className="text-[#E8B84B]" />
        <h2 className="text-base font-bold text-[#1E2A45]">
          Bình luận
          {!loading && (
            <span className="ml-2 text-sm font-mono text-[#5A6178]">({totalCount})</span>
          )}
        </h2>
      </div>

      <div className="p-6 space-y-6">
        {/* New comment input */}
        <CommentInput postId={postId} onSubmit={handleTopLevelAdded} />

        {/* Divider */}
        {(loading || comments.length > 0 || error) && (
          <div className="border-t border-[#E2E4EA]" />
        )}

        {/* State */}
        {loading && (
          <div className="flex items-center justify-center py-8 gap-3 text-[#5A6178]">
            <Loader2 size={20} className="animate-spin text-[#E8B84B]" />
            <span className="text-sm">Đang tải bình luận...</span>
          </div>
        )}

        {error && !loading && (
          <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        {!loading && !error && comments.length === 0 && (
          <div className="text-center py-8 text-[#8B91A5]">
            <MessageSquare className="mx-auto mb-3 opacity-30" size={36} />
            <p className="text-sm font-medium">Chưa có bình luận nào.</p>
            <p className="text-xs mt-1">Hãy là người đầu tiên bình luận!</p>
          </div>
        )}

        {/* Comment list */}
        {!loading && comments.length > 0 && (
          <div className="space-y-6">
            {comments.map((comment) => (
              <SingleComment
                key={comment.id}
                comment={comment}
                postId={postId}
                onDelete={handleDelete}
                onReplyAdded={handleReplyAdded}
                onVoteChange={handleVoteChange}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

