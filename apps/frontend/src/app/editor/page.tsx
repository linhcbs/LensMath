'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { postsApi, ApiError } from '@/lib/api';
import { MathToolbar } from '@/components/MathToolbar';
import { RichToolbar } from '@/components/RichToolbar';
import { MarkdownRenderer } from '@/components/MarkdownRenderer';
import { AppHeader } from '@/components/AppHeader';
import { AppFooter } from '@/components/AppFooter';
import {
  Image as ImageIcon,
  FileText,
  Globe,
  Eye,
  Code,
  Save,
  ChevronLeft,
  Loader2,
  Tag as TagIcon,
  AlertCircle,
  Info,
  Settings,
} from 'lucide-react';

function EditorComponent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get('id');

  // currentPostId tracks the post being edited.
  // Initialized from URL param; updated after first create so subsequent saves PATCH the same record.
  const [currentPostId, setCurrentPostId] = useState<string | null>(editId);

  const { user, accessToken, isLoading: authLoading } = useAuth();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [mediaUrls, setMediaUrls] = useState<string[]>([]);
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED'>('DRAFT');
  const [tagsInput, setTagsInput] = useState('');
  const [locale, setLocale] = useState('vi');

  // History stack for Undo / Redo
  const historyRef = useRef<string[]>(['']);
  const historyIndexRef = useRef<number>(0);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const updateHistoryState = () => {
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
  };

  const pushHistory = (newVal: string) => {
    const currentHist = historyRef.current.slice(0, historyIndexRef.current + 1);
    if (currentHist[currentHist.length - 1] !== newVal) {
      currentHist.push(newVal);
      if (currentHist.length > 50) {
        currentHist.shift();
      }
      historyRef.current = currentHist;
      historyIndexRef.current = currentHist.length - 1;
      updateHistoryState();
    }
  };

  const handleContentChange = (newVal: string) => {
    setContent(newVal);
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      pushHistory(newVal);
    }, 300);
  };

  const handleUndo = () => {
    if (historyIndexRef.current > 0) {
      historyIndexRef.current -= 1;
      const prev = historyRef.current[historyIndexRef.current];
      setContent(prev);
      updateHistoryState();
      setTimeout(() => textareaRef.current?.focus(), 0);
    }
  };

  const handleRedo = () => {
    if (historyIndexRef.current < historyRef.current.length - 1) {
      historyIndexRef.current += 1;
      const next = historyRef.current[historyIndexRef.current];
      setContent(next);
      updateHistoryState();
      setTimeout(() => textareaRef.current?.focus(), 0);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
      e.preventDefault();
      handleUndo();
      return;
    }
    if (
      ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') ||
      ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')
    ) {
      e.preventDefault();
      handleRedo();
      return;
    }
  };

  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [previewMode, setPreviewMode] = useState<'split' | 'edit' | 'preview'>('split');

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Draft key for offline persistence
  const draftKey = `lensmath_editor_draft_${editId || 'new'}`;

  // Restore local draft on mount if not editing existing post or if draft exists
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!editId) {
      const savedDraft = localStorage.getItem(draftKey);
      if (savedDraft) {
        try {
          const parsed = JSON.parse(savedDraft);
          if (parsed.title || parsed.content) {
            setTitle(parsed.title || '');
            setContent(parsed.content || '');
            historyRef.current = [parsed.content || ''];
            setCoverImageUrl(parsed.coverImageUrl || '');
            setMediaUrls(parsed.mediaUrls || []);
            setTagsInput(parsed.tagsInput || '');
            setLocale(parsed.locale || 'vi');
          }
        } catch {
          // Ignore corrupted draft
        }
      }
    }
  }, [editId, draftKey]);

  // Auto-save draft to localStorage whenever content changes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!title && !content) return;
    const timeout = setTimeout(() => {
      localStorage.setItem(
        draftKey,
        JSON.stringify({
          title,
          content,
          coverImageUrl,
          mediaUrls,
          tagsInput,
          locale,
          updatedAt: Date.now(),
        }),
      );
    }, 1000);
    return () => clearTimeout(timeout);
  }, [title, content, coverImageUrl, mediaUrls, tagsInput, locale, draftKey]);

  // Fetch post if in edit mode
  useEffect(() => {
    if (!editId) return;

    const fetchPost = async () => {
      setFetchLoading(true);
      try {
        const post = await postsApi.get(editId);
        setTitle(post.title);
        setContent(post.content);
        historyRef.current = [post.content];
        historyIndexRef.current = 0;
        updateHistoryState();
        setCoverImageUrl(post.coverImageUrl || '');
        setMediaUrls(post.mediaUrls || []);
        setStatus(post.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT');
        setTagsInput(post.tags.map(t => t.name).join(', '));
        setLocale(post.locale || 'vi');
      } catch (err) {
        setError('Không thể tải bài viết để chỉnh sửa.');
      } finally {
        setFetchLoading(false);
      }
    };

    fetchPost();
  }, [editId]);

  const insertText = (textToInsert: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;

    const before = text.substring(0, start);
    const after = text.substring(end, text.length);
    const newContent = before + textToInsert + after;

    setContent(newContent);
    pushHistory(newContent);

    setTimeout(() => {
      textarea.focus();
      textarea.selectionStart = textarea.selectionEnd = start + textToInsert.length;
    }, 0);
  };

  const wrapSelection = (prefix: string, suffix = '', defaultText = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selectedText = text.substring(start, end);

    const replacement = selectedText ? `${prefix}${selectedText}${suffix}` : `${prefix}${defaultText}${suffix}`;
    const newText = text.substring(0, start) + replacement + text.substring(end);

    setContent(newText);
    pushHistory(newText);

    setTimeout(() => {
      textarea.focus();
      if (!selectedText && defaultText) {
        textarea.selectionStart = start + prefix.length;
        textarea.selectionEnd = start + prefix.length + defaultText.length;
      } else {
        textarea.selectionStart = textarea.selectionEnd = start + replacement.length;
      }
    }, 0);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, isCover = false) => {
    const file = e.target.files?.[0];
    if (!file || !accessToken) return;

    e.target.value = '';

    if (!file.type.startsWith('image/')) {
      setError('Chỉ cho phép tải lên tệp tin hình ảnh (JPEG, PNG, WebP, GIF). Không hỗ trợ file âm thanh, video hay tài liệu.');
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      setError('Dung lượng ảnh vượt quá giới hạn 3MB/ảnh. Vui lòng chọn tệp nhỏ hơn.');
      return;
    }

    if (!isCover && mediaUrls.length >= 6) {
      setError('Mỗi bài viết chỉ được tối đa 6 ảnh đính kèm trong bài (và 1 ảnh bìa, tổng cộng tối đa 7 ảnh).');
      return;
    }

    setUploading(true);
    setError('');
    try {
      const result = await postsApi.uploadFile(file, accessToken);
      if (isCover) {
        setCoverImageUrl(result.url);
      } else {
        setMediaUrls(prev => [...prev, result.url]);
        const imageMarkdown = `\n![${file.name}](${result.url})\n`;
        insertText(imageMarkdown);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Tải file lên thất bại. Vui lòng thử lại.');
      }
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const effectiveToken = accessToken || (typeof window !== 'undefined' ? localStorage.getItem('lensmath_access_token') : null);
    if (!effectiveToken) {
      setError('Vui lòng đăng nhập để lưu bài viết');
      return;
    }

    if (!title.trim() || !content.trim()) {
      setError('Tiêu đề và nội dung bài viết không được để trống');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    const tags = tagsInput
      .split(/[, ]+/)
      .map(t => t.trim().toLowerCase())
      .filter(t => t.length > 0);

    const postData = {
      title,
      content,
      coverImageUrl: coverImageUrl || null,
      mediaUrls,
      status,
      tags,
      locale,
    };

    try {
      if (currentPostId) {
        // Update the existing post (whether originally opened via ?id= or created in this session)
        await postsApi.update(currentPostId, postData, effectiveToken);
        if (typeof window !== 'undefined') {
          localStorage.removeItem(draftKey);
        }
        if (status === 'PUBLISHED') {
          setSuccess('Đã đăng bài viết thành công!');
        } else {
          setSuccess('Đã lưu bản nháp thành công!');
        }
      } else {
        // First save — create a new post record
        const newPost = await postsApi.create(postData, effectiveToken);
        if (typeof window !== 'undefined') {
          localStorage.removeItem(draftKey);
        }
        // Store the ID so subsequent saves update this same record
        setCurrentPostId(newPost.id);
        // Update URL without a full navigation (no page reload)
        window.history.replaceState(null, '', `/editor?id=${newPost.id}`);

        if (status === 'PUBLISHED') {
          setSuccess('Đã đăng bài viết thành công! Đang chuyển hướng...');
          setTimeout(() => {
            router.push(`/blog/${newPost.slug}`);
          }, 1500);
        } else {
          setSuccess('Đã lưu bản nháp thành công! Bạn có thể tiếp tục chỉnh sửa.');
        }
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Có lỗi xảy ra khi lưu bài viết.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || fetchLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6]">
        <div className="text-center">
          <Loader2 className="w-10 h-10 animate-spin text-[#E8B84B] mx-auto mb-4" />
          <p className="text-[#5A6178] font-medium">Đang tải...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6] p-4">
        <div className="max-w-md w-full bg-white border border-[#E2E4EA] rounded-2xl p-8 text-center shadow-lg">
          <AlertCircle className="w-16 h-16 text-[#E8B84B] mx-auto mb-4" />
          <h2 className="text-xl font-bold text-[#1E2A45] mb-2 font-serif">Bạn cần đăng nhập</h2>
          <p className="text-[#5A6178] mb-6">
            Hãy đăng nhập tài khoản LensMath để sử dụng trình soạn thảo bài viết.
          </p>
          <div className="flex gap-4">
            <button
              onClick={() => router.push('/auth/login')}
              className="flex-1 btn btn-primary py-2.5"
            >
              Đăng nhập ngay
            </button>
            <button
              onClick={() => router.push('/')}
              className="flex-1 btn btn-outline py-2.5 text-sm whitespace-nowrap"
            >
              Quay lại Trang chủ
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] page-fade-in">
      {/* Header / Navbar */}
      <AppHeader pageName="Soạn bài" hideNewPostButton={true} />

      {/* Editor Sub-Header */}
      <header className="sticky top-0 z-30 bg-[#1E2A45] text-white px-6 py-2 flex items-center justify-between border-b border-[#141D30] shadow-sm">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push('/blog')}
            className="p-1 hover:bg-white/10 rounded-lg transition-colors flex items-center gap-2 cursor-pointer text-xs font-semibold"
            title="Quay lại danh sách Blog"
          >
            <ChevronLeft size={18} /> Quay lại Blog
          </button>
        </div>

        <div className="flex items-center gap-3">
          {/* Layout controls */}
          <div className="hidden md:flex bg-[#141D30] rounded-lg p-1 border border-white/10">
            <button
              onClick={() => setPreviewMode('edit')}
              className={`px-3 py-1 text-xs font-semibold rounded-md flex items-center gap-1.5 transition-colors ${previewMode === 'edit' ? 'bg-[#E8B84B] text-[#1A1E2C]' : 'text-white/70 hover:text-white'
                }`}
            >
              <Code size={13} />
              Chỉ soạn thảo
            </button>
            <button
              onClick={() => setPreviewMode('split')}
              className={`px-3 py-1 text-xs font-semibold rounded-md flex items-center gap-1.5 transition-colors ${previewMode === 'split' ? 'bg-[#E8B84B] text-[#1A1E2C]' : 'text-white/70 hover:text-white'
                }`}
            >
              <FileText size={13} />
              Chia đôi
            </button>
            <button
              onClick={() => setPreviewMode('preview')}
              className={`px-3 py-1 text-xs font-semibold rounded-md flex items-center gap-1.5 transition-colors ${previewMode === 'preview' ? 'bg-[#E8B84B] text-[#1A1E2C]' : 'text-white/70 hover:text-white'
                }`}
            >
              <Eye size={13} />
              Xem trước
            </button>
          </div>

          <button
            onClick={() => handleSubmit()}
            disabled={loading}
            className="btn bg-[#E8B84B] hover:bg-[#F0CC70] text-[#1A1E2C] px-5 py-1.5 text-xs flex items-center gap-2 font-bold shadow-md cursor-pointer"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            {currentPostId ? (status === 'PUBLISHED' ? 'Cập nhật & Đăng' : 'Lưu bản nháp') : (status === 'PUBLISHED' ? 'Đăng bài viết' : 'Lưu bản nháp')}
          </button>
        </div>
      </header>

      {/* Message banners */}
      {error && (
        <div className="bg-red-50 border-b border-red-200 text-red-700 px-6 py-2.5 text-xs flex items-center gap-2">
          <AlertCircle size={14} className="shrink-0" />
          {error}
        </div>
      )}
      {success && (
        <div className="bg-green-50 border-b border-green-200 text-green-700 px-6 py-2.5 text-xs flex items-center gap-2">
          <FileText size={14} className="shrink-0" />
          {success}
        </div>
      )}

      {/* Workspace */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Left Side: Dedicated Text & Math Editor */}
        <div
          className={`flex-1 flex flex-col p-4 md:p-5 overflow-hidden ${previewMode === 'preview' ? 'hidden' : 'flex'
            } ${previewMode === 'split' ? 'md:max-w-[50%]' : 'w-full'}`}
        >
          <div className="flex-1 flex flex-col bg-white border border-[#E2E4EA] rounded-xl shadow-xs overflow-hidden">
            {/* Rich Markdown Formatting Toolbar */}
            <RichToolbar
              onWrapSelection={wrapSelection}
              onInsertBlock={insertText}
              onUndo={handleUndo}
              onRedo={handleRedo}
              canUndo={canUndo}
              canRedo={canRedo}
            />

            {/* LaTeX Math Symbols Toolbar */}
            <MathToolbar onInsert={insertText} />

            {/* Upload inline image helper bar */}
            <div className="flex items-center justify-between px-3 py-1.5 bg-[#FAF9F6] border-b border-[#E2E4EA] text-xs text-gray-500">
              <span className="font-semibold text-gray-600 text-[11px]">Nội dung Markdown + LaTeX</span>
              <label className="flex items-center gap-1 cursor-pointer text-[#E8B84B] hover:text-[#C99A2E] font-bold text-[11px]">
                {uploading ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <>
                    <ImageIcon size={12} />
                    Chèn ảnh nội dung ({mediaUrls.length}/6)
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={e => handleFileUpload(e, false)}
                  className="hidden"
                />
              </label>
            </div>

            {/* Main Textarea */}
            <textarea
              ref={textareaRef}
              placeholder="Nhập nội dung bài viết... Hỗ trợ Markdown và công thức LaTeX (ví dụ: $x^2 + y^2 = r^2$ hoặc $$\int_0^\infty e^{-x^2}dx$$)..."
              value={content}
              onChange={e => handleContentChange(e.target.value)}
              onKeyDown={handleKeyDown}
              className="flex-1 w-full p-4 font-mono text-sm leading-relaxed border-none outline-none resize-none bg-white text-[#1E2A45] min-h-[350px]"
              required
            />

            {/* Bottom Keyboard Shortcuts & Status Footer */}
            <div className="flex items-center justify-between px-3 py-1.5 bg-[#FAF9F6] border-t border-[#E2E4EA] text-[11px] text-gray-500 select-none">
              <span className="truncate">
                💡 <strong className="text-gray-700">Ctrl+Z</strong>: Hoàn tác · <strong className="text-gray-700">Ctrl+Y</strong> / <strong className="text-gray-700">Ctrl+Shift+Z</strong>: Làm lại
              </span>
              <span className="font-mono text-[11px] text-gray-400 shrink-0 ml-2">
                {content.length} ký tự
              </span>
            </div>
          </div>
        </div>

        {/* Right Side: Compact Post Settings (Top) + Live Preview (Bottom) */}
        <div
          className={`flex-1 flex flex-col p-4 md:p-5 overflow-y-auto bg-[#FAF9F6] border-l border-[#E2E4EA] ${previewMode === 'edit' ? 'hidden' : 'flex'
            } ${previewMode === 'split' ? 'md:max-w-[50%]' : 'w-full'}`}
        >
          <div className="max-w-3xl mx-auto w-full space-y-4">
            {/* ── Compact Metadata Settings Card ── */}
            <div className="bg-white p-4 border border-[#E2E4EA] rounded-xl shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-[#E2E4EA] pb-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#1E2A45] uppercase tracking-wider">
                  <Settings size={14} className="text-[#E8B84B]" />
                  {currentPostId ? 'Cài đặt bài viết' : 'Soạn bài viết mới'}
                </div>
                <span className="text-[11px] font-mono text-gray-400">
                  {status === 'PUBLISHED' ? '🟢 Công khai' : '🟡 Bản nháp'}
                </span>
              </div>

              {/* Row 1: Title Input */}
              <div>
                <label className="block text-xs font-semibold text-[#1E2A45] mb-1">Tiêu đề bài viết</label>
                <input
                  type="text"
                  placeholder="Nhập tiêu đề bài viết..."
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm font-semibold border border-[#E2E4EA] rounded-lg bg-[#FAF9F6] focus:bg-white focus:outline-none focus:border-[#E8B84B]"
                  required
                />
              </div>

              {/* Row 2: Cover Image */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-[#1E2A45]">Ảnh bìa (Cover Image)</label>
                  {coverImageUrl && (
                    <button
                      type="button"
                      onClick={() => setCoverImageUrl('')}
                      className="text-[11px] text-red-500 hover:underline cursor-pointer"
                    >
                      Xóa ảnh bìa
                    </button>
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="URL ảnh bìa hoặc bấm nút Tải lên..."
                    value={coverImageUrl}
                    onChange={e => setCoverImageUrl(e.target.value)}
                    className="flex-1 min-w-0 px-3 py-1.5 text-xs border border-[#E2E4EA] rounded-lg bg-[#FAF9F6] focus:bg-white focus:outline-none focus:border-[#E8B84B]"
                  />
                  <label className="btn btn-outline py-1 px-3 text-xs flex items-center gap-1.5 cursor-pointer shrink-0 rounded-lg hover:border-[#E8B84B] hover:text-[#E8B84B] transition-colors" style={{ width: "50%" }}>
                    <ImageIcon size={13} />
                    <span>Tải lên</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={e => handleFileUpload(e, true)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Row 3: Tags & Language & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Tags */}
                <div>
                  <label className="block text-xs font-semibold text-[#1E2A45] mb-1">Tags (cách nhau bởi dấu phẩy)</label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="vd: calculus, geometry"
                      value={tagsInput}
                      onChange={e => setTagsInput(e.target.value)}
                      className="w-full pl-7 pr-3 py-1.5 text-xs border border-[#E2E4EA] rounded-lg bg-[#FAF9F6] focus:bg-white focus:outline-none focus:border-[#E8B84B]"
                    />
                    <TagIcon size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  </div>
                </div>

                {/* Language & Status Row */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#1E2A45] mb-1">Ngôn ngữ</label>
                    <div className="relative">
                      <select
                        value={locale}
                        onChange={e => setLocale(e.target.value)}
                        className="w-full pl-7 pr-2 py-1.5 text-xs border border-[#E2E4EA] rounded-lg bg-[#FAF9F6] focus:bg-white focus:outline-none focus:border-[#E8B84B] appearance-none cursor-pointer"
                      >
                        <option value="vi">Tiếng Việt</option>
                        <option value="en">English</option>
                      </select>
                      <Globe size={13} className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1E2A45] mb-1">Trạng thái</label>
                    <div className="flex bg-gray-100 rounded-lg p-0.5 border border-gray-200 h-[31px]">
                      <button
                        type="button"
                        onClick={() => setStatus('DRAFT')}
                        className={`flex-1 text-[11px] font-bold rounded-md transition-colors ${status === 'DRAFT' ? 'bg-[#1E2A45] text-white shadow-xs' : 'text-gray-600 hover:text-gray-900'
                          }`}
                      >
                        Nháp
                      </button>
                      <button
                        type="button"
                        onClick={() => setStatus('PUBLISHED')}
                        className={`flex-1 text-[11px] font-bold rounded-md transition-colors ${status === 'PUBLISHED' ? 'bg-[#E8B84B] text-[#1A1E2C] shadow-xs' : 'text-gray-600 hover:text-gray-900'
                          }`}
                      >
                        Đăng
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Small Guidelines tip */}
              <div className="flex items-center gap-1.5 text-[11px] text-gray-500 bg-amber-50/60 border border-amber-100 rounded-md px-2.5 py-1">
                <Info size={12} className="text-[#E8B84B] shrink-0" />
                <span>Tối đa 1 ảnh bìa + 6 ảnh nội dung (max 3MB/ảnh).</span>
              </div>
            </div>

            {/* ── Live Preview Section ── */}
            <div className="space-y-3">
              <div className="text-xs uppercase tracking-wider text-[#E8B84B] font-bold flex items-center gap-1">
                <Eye size={13} />
                Xem trước thời gian thực (Live Preview)
              </div>

              {coverImageUrl && (
                <div className="relative w-full aspect-video rounded-xl overflow-hidden shadow-sm border border-[#E2E4EA]">
                  <img
                    src={coverImageUrl}
                    alt="Post Cover"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <h1 className="text-2xl font-extrabold text-[#1E2A45] font-serif leading-tight">
                {title || 'Chưa nhập tiêu đề bài viết'}
              </h1>

              {/* Tags preview */}
              {tagsInput && (
                <div className="flex flex-wrap gap-1.5">
                  {tagsInput
                    .split(/[, ]+/)
                    .filter(t => t.trim().length > 0)
                    .map((tag, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 bg-[#1E2A45]/5 text-[#1E2A45] border border-[#1E2A45]/15 text-[11px] font-semibold rounded-full font-mono"
                      >
                        #{tag.trim().toLowerCase()}
                      </span>
                    ))}
                </div>
              )}

              {/* Content Preview Box */}
              <div className="bg-white p-5 border border-[#E2E4EA] rounded-xl shadow-xs min-h-[300px]">
                {content ? (
                  <MarkdownRenderer content={content} />
                ) : (
                  <p className="text-gray-400 italic text-sm">Nhập nội dung ở khung soạn thảo bên trái để xem trước tại đây...</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      <AppFooter variant="dark" />
    </div>
  );
}

export default function EditorPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6]">
          <div className="text-center">
            <Loader2 className="w-10 h-10 animate-spin text-[#E8B84B] mx-auto mb-4" />
            <p className="text-[#5A6178] font-medium">Đang tải...</p>
          </div>
        </div>
      }
    >
      <EditorComponent />
    </Suspense>
  );
}
