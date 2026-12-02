import { renderMarkdownDocument } from "@ilovecode33/md-render";
import type { Post, PostEntry } from "./types";

/** Trims an excerpt at a word boundary when it exceeds `limit` characters. */
export function shortExcerpt(text: string, limit = 180): string {
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit);
  const boundary = cut.lastIndexOf(" ");
  const trimmed = boundary > 0 ? cut.slice(0, boundary) : cut;
  return `${trimmed.trimEnd()}…`;
}

/** Extracts the first level-1 Markdown heading, falling back to `fallback`. */
export function extractPostTitle(markdown: string, fallback: string): string {
  return /^#\s+(.+)$/m.exec(markdown)?.[1]?.trim() ?? fallback;
}

/** Renders a single Markdown post entry into a display-ready `Post`. */
export function buildPost(slug: string, date: string, markdown: string): Post {
  const document = renderMarkdownDocument(markdown);
  return {
    slug,
    date,
    title: extractPostTitle(markdown, slug),
    html: document.html,
    excerpt: shortExcerpt(document.excerpt),
    readingMinutes: document.readingMinutes,
  };
}

/** Builds a post catalog ordered newest-first by ISO `date`. */
export function createPostCatalog(entries: readonly PostEntry[]): Post[] {
  return entries
    .map((entry) => buildPost(entry.slug, entry.date, entry.markdown))
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** Looks up a post by its route slug inside a post list. */
export function findPostIn(posts: readonly Post[], slug: string | undefined): Post | undefined {
  if (!slug) return undefined;
  return posts.find((post) => post.slug === slug);
}
