import { RAW_POSTS, type RawPost } from "@ilovecode33/blog-posts";
import { renderMarkdownDocument } from "@ilovecode33/md-render";

export interface Post {
  slug: string;
  date: string;
  title: string;
  html: string;
  excerpt: string;
  readingMinutes: number;
}

/** Trims a preview at a word boundary instead of cutting mid-word. */
export function shortExcerpt(text: string, limit = 180): string {
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit);
  const boundary = cut.lastIndexOf(" ");
  const trimmed = boundary > 0 ? cut.slice(0, boundary) : cut;
  return `${trimmed.trimEnd()}…`;
}

/** Renders one raw Markdown post through `@ilovecode33/md-render`. */
export function renderPost(raw: RawPost): Post {
  const document = renderMarkdownDocument(raw.markdown);
  return {
    slug: raw.slug,
    date: raw.date,
    title: /^#\s+(.+)$/m.exec(raw.markdown)?.[1]?.trim() ?? raw.slug,
    html: document.html,
    excerpt: shortExcerpt(document.excerpt),
    readingMinutes: document.readingMinutes,
  };
}

/** Rendered posts, ordered newest-first matching `@ilovecode33/blog-posts`. */
export const POSTS: Post[] = RAW_POSTS.map(renderPost);

/** Looks a rendered post up by its route slug. */
export function findPost(slug: string | undefined): Post | undefined {
  if (!slug) return undefined;
  return POSTS.find((post) => post.slug === slug);
}
