'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { reportsApi, ApiError } from '@/lib/api';
import { AlertCircle, CheckCircle, ShieldAlert, X, Loader2 } from 'lucide-react';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  entityType: 'post' | 'question' | 'answer' | 'comment' | 'user';
  entityId: string;
  targetTitle?: string;
  onSuccess?: () => void;
}

const REPORT_REASONS = [
  'Spam hoặc quảng cáo rác',
  'Ngôn từ kích động thù địch / Xúc phạm',
  'Thông tin sai lệch / Lừa đảo',
  'Nội dung phản cảm / Đồi trụy',
  'Quấy rối hoặc đe dọa người khác',
  'Vi phạm bản quyền / Đạo văn',
  'Khác',
];

export default function ReportModal({
  isOpen,
  onClose,
  entityType,
  entityId,
  targetTitle,
  onSuccess,
}: ReportModalProps) {
  const { accessToken, user } = useAuth();
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const entityLabel =
    entityType === 'post'
      ? 'bài viết'
      : entityType === 'comment'
      ? 'bình luận'
      : entityType === 'user'
      ? 'người dùng'
      : entityType === 'question'
      ? 'câu hỏi'
      : 'câu trả lời';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) {
      setError('Bạn cần đăng nhập để gửi báo cáo vi phạm.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const data: any = {
        reason,
        details: details.trim() || undefined,
      };

      if (entityType === 'post') data.postId = entityId;
      else if (entityType === 'comment') data.commentId = entityId;
      else if (entityType === 'user') data.reportedUserId = entityId;
      else if (entityType === 'question') data.questionId = entityId;
      else if (entityType === 'answer') data.answerId = entityId;

      const res = await reportsApi.create(data, accessToken);
      setSuccessMsg(res.message || 'Báo cáo vi phạm đã được gửi thành công.');
      if (onSuccess) onSuccess();
    } catch (err: any) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(err?.message || 'Có lỗi xảy ra khi gửi báo cáo. Vui lòng thử lại sau.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setError(null);
    setSuccessMsg(null);
    setDetails('');
    setReason(REPORT_REASONS[0]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden relative border border-gray-100">
        {/* Header bar */}
        <div className="bg-[#1E2A45] px-6 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-red-500/20 text-red-400 border border-red-500/30 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold font-lora text-white">
                Báo cáo vi phạm {entityLabel}
              </h2>
              <p className="text-[11px] text-gray-300 font-mono">
                LensMath Moderation System
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {targetTitle && (
            <div className="mb-4 p-3 bg-amber-50/80 border border-amber-200/80 rounded-xl text-xs text-[#5A6178]">
              <span className="font-semibold text-[#1E2A45]">Chủ thể báo cáo: </span>
              <span className="italic">{targetTitle}</span>
            </div>
          )}

          {successMsg ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-14 h-14 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Báo cáo đã được ghi nhận!</h3>
                <p className="text-sm text-gray-600 mt-1 max-w-sm mx-auto">
                  {successMsg}
                </p>
              </div>
              <p className="text-xs text-gray-400">
                Ban quản trị LensMath sẽ xem xét và xử lý theo tiêu chuẩn cộng đồng.
              </p>
              <button
                onClick={handleClose}
                className="w-full py-2.5 bg-[#1E2A45] hover:bg-[#2B3D5E] text-white rounded-xl font-medium transition-colors shadow-sm"
              >
                Đóng
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Lý do vi phạm <span className="text-red-500">*</span>
                </label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#E8B84B] focus:border-[#E8B84B] transition-all"
                >
                  {REPORT_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Trình bày chi tiết (text)
                </label>
                <textarea
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  rows={3}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#E8B84B] focus:border-[#E8B84B] transition-all resize-none"
                  placeholder="Vui lòng cung cấp thêm thông tin, liên kết hoặc bằng chứng cụ thể để Admin dễ dàng xác minh..."
                ></textarea>
                <p className="text-[11px] text-gray-400 mt-1">
                  Mỗi người dùng chỉ được gửi báo cáo 1 lần cho chủ thể này.
                </p>
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold text-sm transition-colors"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white rounded-xl font-semibold text-sm transition-all shadow-sm disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang gửi...</span>
                    </>
                  ) : (
                    <span>Gửi báo cáo</span>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
