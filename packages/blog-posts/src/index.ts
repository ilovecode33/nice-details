import entries from "virtual:blog-posts";
import { extractFrontmatter, findRawPostIn, parseRawPost, sortRawPosts } from "./frontmatter";
import type { RawPost } from "./types";

/** All Markdown posts discovered from `posts/*.md`, sorted newest-first. */
export const RAW_POSTS: RawPost[] = sortRawPosts(
  entries.map((entry) => parseRawPost(entry.slug, entry.source)),
);

/** Looks up a raw Markdown post by its route slug. */
export function findRawPost(slug: string | undefined): RawPost | undefined {
  return findRawPostIn(RAW_POSTS, slug);
}

export { extractFrontmatter, findRawPostIn, parseRawPost, sortRawPosts };
export type { RawPost };
