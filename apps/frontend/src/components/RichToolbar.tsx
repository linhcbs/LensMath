'use client';

import React from 'react';
import {
  Undo,
  Redo,
  Bold,
  Italic,
  Strikethrough,
  Heading1,
  Heading2,
  Heading3,
  Quote,
  Code,
  List,
  ListOrdered,
  Link as LinkIcon,
  Table,
  Minus,
  CheckSquare,
  FileCode,
} from 'lucide-react';

interface RichToolbarProps {
  onWrapSelection: (prefix: string, suffix?: string, defaultText?: string) => void;
  onInsertBlock: (block: string) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
}

export const RichToolbar: React.FC<RichToolbarProps> = ({
  onWrapSelection,
  onInsertBlock,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
}) => {
  const tools = [
    {
      icon: <Undo size={15} />,
      title: 'Hoàn tác (Ctrl+Z / ⌘Z)',
      action: onUndo,
      disabled: !canUndo,
    },
    {
      icon: <Redo size={15} />,
      title: 'Làm lại (Ctrl+Y / Ctrl+Shift+Z / ⌘⇧Z)',
      action: onRedo,
      disabled: !canRedo,
    },
    {
      type: 'divider',
    },
    {
      icon: <Bold size={15} />,
      title: 'In đậm (**text**)',
      action: () => onWrapSelection('**', '**', 'văn bản in đậm'),
    },
    {
      icon: <Italic size={15} />,
      title: 'In nghiêng (*text*)',
      action: () => onWrapSelection('*', '*', 'văn bản in nghiêng'),
    },
    {
      icon: <Strikethrough size={15} />,
      title: 'Gạch ngang (~~text~~)',
      action: () => onWrapSelection('~~', '~~', 'văn bản gạch ngang'),
    },
    {
      type: 'divider',
    },
    {
      icon: <Heading1 size={15} />,
      title: 'Tiêu đề lớn 1 (# Title)',
      action: () => onWrapSelection('# ', '', 'Tiêu đề cấp 1'),
    },
    {
      icon: <Heading2 size={15} />,
      title: 'Tiêu đề 2 (## Title)',
      action: () => onWrapSelection('## ', '', 'Tiêu đề cấp 2'),
    },
    {
      icon: <Heading3 size={15} />,
      title: 'Tiêu đề nhỏ 3 (### Title)',
      action: () => onWrapSelection('### ', '', 'Tiêu đề cấp 3'),
    },
    {
      type: 'divider',
    },
    {
      icon: <List size={15} />,
      title: 'Danh sách dấu chấm (- item)',
      action: () => onWrapSelection('- ', '', 'Mục danh sách'),
    },
    {
      icon: <ListOrdered size={15} />,
      title: 'Danh sách đánh số (1. item)',
      action: () => onWrapSelection('1. ', '', 'Mục số thứ tự'),
    },
    {
      icon: <CheckSquare size={15} />,
      title: 'Danh sách công việc (- [ ] todo)',
      action: () => onWrapSelection('- [ ] ', '', 'Công việc cần làm'),
    },
    {
      type: 'divider',
    },
    {
      icon: <Quote size={15} />,
      title: 'Trích dẫn (> quote)',
      action: () => onWrapSelection('> ', '', 'Đoạn trích dẫn'),
    },
    {
      icon: <Code size={15} />,
      title: 'Mã nội dòng (`code`)',
      action: () => onWrapSelection('`', '`', 'code'),
    },
    {
      icon: <FileCode size={15} />,
      title: 'Khối mã nguồn (```code```)',
      action: () => onInsertBlock('\n```python\n# Viết code tại đây\nprint("Hello, LensMath!")\n```\n'),
    },
    {
      icon: <LinkIcon size={15} />,
      title: 'Chèn liên kết ([tên](url))',
      action: () => onWrapSelection('[', '](https://example.com)', 'Tiêu đề liên kết'),
    },
    {
      icon: <Table size={15} />,
      title: 'Tạo bảng biểu',
      action: () =>
        onInsertBlock(
          '\n| Tiêu đề 1 | Tiêu đề 2 | Tiêu đề 3 |\n|---|---|---|\n| Giá trị 1 | Giá trị 2 | Giá trị 3 |\n| Giá trị 4 | Giá trị 5 | Giá trị 6 |\n',
        ),
    },
    {
      icon: <Minus size={15} />,
      title: 'Đường kẻ ngang phân cách (---)',
      action: () => onInsertBlock('\n---\n'),
    },
  ];

  return (
    <div className="flex items-center flex-wrap gap-1 px-3 py-1.5 bg-[#FAF9F6] border-b border-[#E2E4EA] text-slate-700">
      <span className="text-[11px] font-bold text-[#1E2A45] uppercase tracking-wider mr-1 select-none">
        Định dạng:
      </span>
      {tools.map((item, idx) => {
        if (item.type === 'divider') {
          return <div key={idx} className="w-[1px] h-4 bg-[#E2E4EA] mx-0.5" />;
        }
        return (
          <button
            key={idx}
            type="button"
            title={item.title}
            onClick={item.action}
            disabled={item.disabled}
            className={`p-1.5 rounded-md transition-colors ${
              item.disabled
                ? 'opacity-30 cursor-not-allowed text-gray-400'
                : 'hover:bg-white hover:text-[#E8B84B] hover:shadow-xs border border-transparent hover:border-[#E2E4EA] text-[#3A4560] cursor-pointer'
            }`}
          >
            {item.icon}
          </button>
        );
      })}
    </div>
  );
};
