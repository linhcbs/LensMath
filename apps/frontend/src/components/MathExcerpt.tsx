'use client';

import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

interface MathExcerptProps {
  content: string;
  maxLength?: number;
  className?: string;
}

/**
  Extracts clean content excerpt while preserving LaTeX math ($...$ and $$...$$)
 */
export function getMathExcerpt(markdown: string, maxLength = 160): string {
  if (!markdown) return '';

  // 1. Remove image syntax ![alt](url)
  let clean = markdown.replace(/!\[.*?\]\(.*?\)/g, '');
  // 2. Remove code blocks ``` ... ```
  clean = clean.replace(/`{3,}[\s\S]*?`{3,}/g, '');
  // 3. Remove header hashes #, ##, etc.
  clean = clean.replace(/^#+\s+/gm, '');
  // 4. Convert links [text](url) to text
  clean = clean.replace(/\[(.*?)\]\(.*?\)/g, '$1');
  // 5. Convert block math $$ ... $$ to inline math $ ... $ for compact preview
  clean = clean.replace(/\$\$\s*([\s\S]*?)\s*\$\$/g, ' $$$1$$ ');

  clean = clean.trim();

  if (clean.length <= maxLength) return clean;

  // Truncate at maxLength without breaking inside a math delimiter $...$
  let truncated = clean.substring(0, maxLength);
  const dollarMatches = truncated.match(/\$/g);
  const dollarCount = dollarMatches ? dollarMatches.length : 0;
  
  if (dollarCount % 2 !== 0) {
    const nextDollarIndex = clean.indexOf('$', maxLength);
    if (nextDollarIndex !== -1 && nextDollarIndex - maxLength < 35) {
      truncated = clean.substring(0, nextDollarIndex + 1);
    } else {
      const lastDollar = truncated.lastIndexOf('$');
      if (lastDollar !== -1) {
        truncated = truncated.substring(0, lastDollar);
      }
    }
  }

  return truncated.trim() + '...';
}

export const MathExcerpt: React.FC<MathExcerptProps> = ({
  content,
  maxLength = 160,
  className = '',
}) => {
  const excerpt = getMathExcerpt(content, maxLength);

  return (
    <div className={`prose-sm text-[#5A6178] leading-relaxed select-none ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          p: ({ children }) => <span className="inline">{children}</span>,
          h1: ({ children }) => <span className="font-bold text-[#1E2A45]">{children} </span>,
          h2: ({ children }) => <span className="font-bold text-[#1E2A45]">{children} </span>,
          h3: ({ children }) => <span className="font-bold text-[#1E2A45]">{children} </span>,
          blockquote: ({ children }) => <span className="italic text-[#5A6178]">{children} </span>,
          code: ({ children }) => (
            <code className="bg-[#FAF9F6] border border-[#E2E4EA] text-red-600 px-1 py-0.5 rounded text-xs font-mono">
              {children}
            </code>
          ),
        }}
      >
        {excerpt}
      </ReactMarkdown>
    </div>
  );
};
