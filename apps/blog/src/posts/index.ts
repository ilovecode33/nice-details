import { renderMarkdownDocument } from "@ilovecode33/md-render";
import bunTestSource from "./bun-test-migration.md";
import bunTodaySource from "./bun-today.md";

export interface Post {
  slug: string;
  /** ISO date shown above the article. */
  date: string;
  /** Title parsed from the document's first `# ` line. */
  title: string;
  html: string;
  excerpt: string;
  readingMinutes: number;
}

/** Trims a preview at a word boundary instead of cutting mid-word. */
function shortExcerpt(text: string, limit = 180): string {
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit);
  return `${cut.slice(0, cut.lastIndexOf(" ")).trimEnd()}…`;
}

function buildPost(slug: string, date: string, markdown: string): Post {
  const document = renderMarkdownDocument(markdown);
  return {
    slug,
    date,
    title: /^#\s+(.+)$/m.exec(markdown)?.[1]?.trim() ?? slug,
    html: document.html,
    excerpt: shortExcerpt(document.excerpt),
    readingMinutes: document.readingMinutes,
  };
}

/** Newest first. */
export const POSTS: Post[] = [
  buildPost("bun-test-migration", "2026-12-02", bunTestSource),
  buildPost("bun-today", "2026-12-01", bunTodaySource),
];

/** Looks a post up by its route slug. */
export function findPost(slug: string | undefined): Post | undefined {
  return POSTS.find((post) => post.slug === slug);
}
