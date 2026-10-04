'use client';

import React, { useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import DOMPurify from 'isomorphic-dompurify';
import 'katex/dist/katex.min.css';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

const slugify = (text: string) => {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
};

const getTextContent = (node: any): string => {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(getTextContent).join('');
  if (node.props && node.props.children) return getTextContent(node.props.children);
  return '';
};

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, className = '' }) => {
  const sanitizedContent = useMemo(() => {
    if (!content) return '';
    return DOMPurify.sanitize(content, {
      USE_PROFILES: { html: true, mathMl: true, svg: true },
      FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'base', 'meta', 'link'],
      FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur'],
    });
  }, [content]);

  return (
    <div className={`markdown-body prose max-w-none dark:prose-invert ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkMath, remarkGfm]}
        rehypePlugins={[[rehypeKatex, { strict: false, throwOnError: false }]]}
        components={{
          h1: ({ children }) => {
            const id = slugify(getTextContent(children));
            return <h1 id={id} className="text-2xl font-bold mt-8 mb-4 text-[#1E2A45] border-b pb-2 scroll-mt-20">{children}</h1>;
          },
          h2: ({ children }) => {
            const id = slugify(getTextContent(children));
            return <h2 id={id} className="text-xl font-bold mt-6 mb-3 text-[#1E2A45] scroll-mt-20">{children}</h2>;
          },
          h3: ({ children }) => {
            const id = slugify(getTextContent(children));
            return <h3 id={id} className="text-lg font-semibold mt-5 mb-2 text-[#1E2A45] scroll-mt-20">{children}</h3>;
          },
          p: ({ children }) => <p className="leading-relaxed mb-4 text-[#22262E] text-base">{children}</p>,
          ul: ({ children }) => <ul className="list-disc pl-6 mb-4 space-y-1">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-6 mb-4 space-y-1">{children}</ol>,
          li: ({ children }) => <li className="text-[#22262E]">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-[#E8B84B] bg-[#FAF9F6] p-4 my-4 rounded-r-md italic text-gray-700">
              {children}
            </blockquote>
          ),
          code: ({ children }: any) => (
            <code className="bg-[#1E2A45]/8 text-[#1E2A45] border border-[#1E2A45]/15 px-1.5 py-0.5 rounded text-[13px] font-mono font-medium">
              {children}
            </code>
          ),
          pre: ({ children }: any) => (
            <pre className="bg-[#0F172A] text-[#F1F5F9] p-4 rounded-xl overflow-x-auto my-4 text-[13.5px] font-mono border border-slate-700/60 shadow-lg leading-relaxed [&_code]:!bg-transparent [&_code]:!text-inherit [&_code]:!p-0 [&_code]:!border-none [&_code]:!shadow-none [&_code]:font-mono">
              {children}
            </pre>
          ),
          table: ({ children }) => (
            <div className="overflow-x-auto my-6 border border-[#E2E4EA] rounded-xl shadow-xs">
              <table className="min-w-full divide-y divide-[#E2E4EA] text-sm text-left border-collapse">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => <thead className="bg-[#FAF9F6] border-b border-[#E2E4EA]">{children}</thead>,
          th: ({ children }) => <th className="px-4 py-2.5 text-xs font-bold text-[#1E2A45] uppercase tracking-wider">{children}</th>,
          tbody: ({ children }) => <tbody className="divide-y divide-[#E2E4EA] bg-white">{children}</tbody>,
          tr: ({ children }) => <tr className="hover:bg-slate-50/70 transition-colors">{children}</tr>,
          td: ({ children }) => <td className="px-4 py-2.5 text-sm text-[#22262E]">{children}</td>,
        }}
      >
        {sanitizedContent}
      </ReactMarkdown>
    </div>
  );
};
