import { describe, expect, test } from "vitest";
import { getPostDetail, listPostSummaries } from "./posts";

describe("blog-api post selectors", () => {
  test("lists summaries without shipping full markdown or HTML", () => {
    const summaries = listPostSummaries();
    expect(summaries.length).toBeGreaterThan(0);

    for (const item of summaries) {
      expect(item.slug).toBeTruthy();
      expect(item.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(item.title.length).toBeGreaterThan(0);
      expect(item.excerpt.length).toBeGreaterThan(0);
      expect(item.readingMinutes).toBeGreaterThanOrEqual(1);
      expect("markdown" in item).toBe(false);
      expect("html" in item).toBe(false);
    }
  });

  test("returns raw markdown detail for known slugs and null for missing ones", () => {
    const [latest] = listPostSummaries();
    const detail = getPostDetail(latest.slug);
    expect(detail).not.toBeNull();
    expect(detail?.slug).toBe(latest.slug);
    expect(detail?.title).toBe(latest.title);
    expect(detail?.markdown.startsWith("# ")).toBe(true);
    expect("html" in (detail ?? {})).toBe(false);

    expect(getPostDetail("missing-article")).toBeNull();
  });
});
