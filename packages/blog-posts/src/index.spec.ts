import { describe, expect, test } from "vitest";
import { findRawPost, RAW_POSTS } from "./index";

describe("blog-posts catalog", () => {
  test("discovers all markdown files under posts/ ordered newest first", () => {
    expect(RAW_POSTS.length).toBeGreaterThan(0);

    const slugs = new Set<string>();
    for (const post of RAW_POSTS) {
      expect(post.slug).toBeTruthy();
      expect(slugs.has(post.slug)).toBe(false);
      slugs.add(post.slug);
      expect(post.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(post.markdown.startsWith("# ")).toBe(true);
    }

    const dates = RAW_POSTS.map((post) => post.date);
    const ordered = [...dates].sort((a, b) => b.localeCompare(a));
    expect(dates).toEqual(ordered);
  });

  test("finds a post by slug and returns undefined for missing slugs", () => {
    const latest = RAW_POSTS[0];
    expect(findRawPost(latest.slug)).toEqual(latest);
    expect(findRawPost("missing-slug")).toBeUndefined();
  });
});
