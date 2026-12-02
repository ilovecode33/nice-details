import bunTestSource from "./articles/bun-test-migration.md";
import bunTodaySource from "./articles/bun-today.md";
import { createPostCatalog, findPostIn } from "./parse";
import type { Post } from "./types";

/** Published blog posts, ordered newest-first. */
export const POSTS: Post[] = createPostCatalog([
  {
    slug: "bun-test-migration",
    date: "2026-12-02",
    markdown: bunTestSource,
  },
  {
    slug: "bun-today",
    date: "2026-12-01",
    markdown: bunTodaySource,
  },
]);

/** Looks up a published post by its route slug. */
export function findPost(slug: string | undefined): Post | undefined {
  return findPostIn(POSTS, slug);
}
