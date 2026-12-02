import { describe, expect, test } from "vitest";
import { findPost, POSTS } from "./posts";

describe("published POSTS catalog", () => {
  test("contains unique, non-empty articles sorted newest first", () => {
    expect(POSTS.length).toBeGreaterThan(0);

    const slugs = new Set<string>();
    for (const post of POSTS) {
      expect(post.slug).toBeTruthy();
      expect(slugs.has(post.slug)).toBe(false);
      slugs.add(post.slug);

      expect(post.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(post.title.length).toBeGreaterThan(0);
      expect(post.excerpt.length).toBeGreaterThan(0);
      expect(post.html.length).toBeGreaterThan(0);
      expect(post.readingMinutes).toBeGreaterThanOrEqual(1);
    }

    const dates = POSTS.map((post) => post.date);
    const sortedDates = [...dates].sort((a, b) => b.localeCompare(a));
    expect(dates).toEqual(sortedDates);
  });

  test("findPost looks up published articles by slug", () => {
    const first = POSTS[0];
    expect(findPost(first.slug)).toEqual(first);
    expect(findPost("non-existent-slug")).toBeUndefined();
  });
});
