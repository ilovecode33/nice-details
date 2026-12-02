import { describe, expect, test } from "vitest";
import { buildPost, createPostCatalog, extractPostTitle, findPostIn, shortExcerpt } from "./parse";

describe("shortExcerpt", () => {
  test("returns short text untouched", () => {
    expect(shortExcerpt("Short text", 50)).toBe("Short text");
  });

  test("trims long text cleanly on a word boundary", () => {
    const result = shortExcerpt("alpha beta gamma delta", 15);
    expect(result).toBe("alpha beta…");
  });

  test("cuts mid-word when no whitespace boundary exists before limit", () => {
    expect(shortExcerpt("superlongsingleword", 8)).toBe("superlon…");
  });
});

describe("extractPostTitle", () => {
  test("reads the first level-1 heading", () => {
    expect(extractPostTitle("# Hello Blog\n\nBody text.", "fallback")).toBe("Hello Blog");
  });

  test("falls back when no level-1 heading is present", () => {
    expect(extractPostTitle("## Subheading only", "my-slug")).toBe("my-slug");
  });
});

describe("buildPost & createPostCatalog", () => {
  test("renders markdown metadata, sanitized html, and sorts newest first", () => {
    const catalog = createPostCatalog([
      {
        slug: "older-post",
        date: "2026-12-01",
        markdown: "# Older Post\n\nFirst paragraph for the older entry.",
      },
      {
        slug: "newer-post",
        date: "2026-12-02",
        markdown: "# Newer Post\n\nSecond paragraph for the newer entry.",
      },
    ]);

    expect(catalog.map((item) => item.slug)).toEqual(["newer-post", "older-post"]);
    expect(catalog[0]).toMatchObject({
      slug: "newer-post",
      date: "2026-12-02",
      title: "Newer Post",
      excerpt: "Second paragraph for the newer entry.",
    });
    expect(catalog[0].readingMinutes).toBeGreaterThanOrEqual(1);
    expect(catalog[0].html).toContain("<p>");
  });

  test("buildPost escapes unsafe html and finds posts by slug", () => {
    const built = buildPost("single", "2026-12-02", "# Single\n\n<script>alert(1)</script>Text");
    expect(built.html).not.toContain("<script>");
    expect(findPostIn([built], "single")?.title).toBe("Single");
    expect(findPostIn([built], undefined)).toBeUndefined();
    expect(findPostIn([built], "missing")).toBeUndefined();
  });
});
