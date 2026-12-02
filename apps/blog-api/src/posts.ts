import { RAW_POSTS, findRawPost, type RawPost } from "@ilovecode33/blog-posts";
import { extractDocumentTitle, summarizeMarkdown } from "@ilovecode33/md-render";

export interface PostSummaryResponse {
  slug: string;
  date: string;
  title: string;
  excerpt: string;
  readingMinutes: number;
}

export interface PostDetailResponse {
  slug: string;
  date: string;
  title: string;
  markdown: string;
}

function toSummary(raw: RawPost): PostSummaryResponse {
  const { title, excerpt, readingMinutes } = summarizeMarkdown(raw.markdown, {
    fallbackTitle: raw.slug,
    maxExcerpt: 180,
  });
  return {
    slug: raw.slug,
    date: raw.date,
    title,
    excerpt,
    readingMinutes,
  };
}

/** Returns lightweight metadata for all posts ordered newest-first. */
export function listPostSummaries(): PostSummaryResponse[] {
  return RAW_POSTS.map(toSummary);
}

/** Looks up a single post and returns its raw Markdown + metadata. */
export function getPostDetail(slug: string): PostDetailResponse | null {
  const raw = findRawPost(slug);
  if (!raw) return null;
  return {
    slug: raw.slug,
    date: raw.date,
    title: extractDocumentTitle(raw.markdown, raw.slug),
    markdown: raw.markdown,
  };
}
