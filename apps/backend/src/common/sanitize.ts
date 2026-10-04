/**
 * Sanitizes markdown / html strings on backend by stripping active executable script tags,
 * event handlers (e.g. onerror=, onload=), javascript: URLs, and dangerous embed/iframe tags.
 */
export function sanitizeMarkdown(content: string): string {
  if (!content) return '';
  return content
    // Strip <script>...</script> tags and contents
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    // Strip dangerous tags: iframe, embed, object, form, base, meta
    .replace(/<\/?(iframe|embed|object|base|meta|form|link)\b[^>]*>/gi, '')
    // Strip on* event attributes (e.g. onerror="...", onload="...")
    .replace(/\s+on[a-zA-Z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    // Break javascript: and vbscript: URLs
    .replace(/\b(javascript|vbscript|data):/gi, '$1 :')
    .trim();
}

/**
 * Strips all HTML tags, leaving clean plain text (ideal for comments and user bio).
 */
export function stripAllHtml(content: string): string {
  if (!content) return '';
  return content
    .replace(/<[^>]*>/g, '')
    .trim();
}
