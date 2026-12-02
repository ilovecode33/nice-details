import {
  extractDocumentTitle,
  renderMarkdownDocument,
  truncateExcerpt,
} from "@ilovecode33/md-render";
import { BLOG_API_URL } from "./apiConfig";

export interface PostSummary {
  slug: string;
  date: string;
  title: string;
  excerpt: string;
  readingMinutes: number;
}

export interface RenderedPost {
  slug: string;
  date: string;
  title: string;
  html: string;
  excerpt: string;
  readingMinutes: number;
}

export interface PostApiDetail {
  slug: string;
  date: string;
  title: string;
  markdown: string;
}

export interface FetchPostsOptions {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
}

function buildApiUrl(baseUrl: string, path: string): string {
  return `${baseUrl.replace(/\/+$/, "")}${path}`;
}

/** Renders a fetched Markdown post response into display-ready HTML + metadata. */
export function renderFetchedPost(detail: PostApiDetail): RenderedPost {
  const document = renderMarkdownDocument(detail.markdown);
  return {
    slug: detail.slug,
    date: detail.date,
    title: detail.title || extractDocumentTitle(detail.markdown, detail.slug),
    html: document.html,
    excerpt: truncateExcerpt(document.excerpt, 180),
    readingMinutes: document.readingMinutes,
  };
}

/** Fetches the ordered article summary list from `@ilovecode33/blog-api`. */
export async function fetchPostSummaries({
  baseUrl = BLOG_API_URL,
  fetchImpl = fetch,
  signal,
}: FetchPostsOptions = {}): Promise<PostSummary[]> {
  const response = await fetchImpl(buildApiUrl(baseUrl, "/posts"), { signal });
  if (!response.ok) {
    throw new Error(`Failed to fetch posts (${response.status})`);
  }
  const payload = (await response.json()) as { posts?: PostSummary[] };
  if (!Array.isArray(payload.posts)) {
    throw new Error("Invalid posts payload");
  }
  return payload.posts;
}

/**
 * Fetches one raw Markdown post from `@ilovecode33/blog-api` and renders it
 * through `@ilovecode33/md-render`. Returns `null` on `404`.
 */
export async function fetchAndRenderPost(
  slug: string,
  { baseUrl = BLOG_API_URL, fetchImpl = fetch, signal }: FetchPostsOptions = {},
): Promise<RenderedPost | null> {
  const response = await fetchImpl(buildApiUrl(baseUrl, `/posts/${encodeURIComponent(slug)}`), {
    signal,
  });
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Failed to fetch post "${slug}" (${response.status})`);
  }
  const detail = (await response.json()) as Partial<PostApiDetail>;
  if (typeof detail.markdown !== "string" || typeof detail.slug !== "string") {
    throw new Error("Invalid post detail payload");
  }
  return renderFetchedPost({
    slug: detail.slug,
    date: detail.date ?? "",
    title: detail.title ?? "",
    markdown: detail.markdown,
  });
}
