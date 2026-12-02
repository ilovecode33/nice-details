import { describe, expect, test } from "vitest";
import { findPost, POSTS, renderPost, shortExcerpt } from "./posts";

describe("blog post renderer", () => {
  test("trims excerpts cleanly at word boundaries", () => {
    expect(shortExcerpt("short", 50)).toBe("short");
    expect(shortExcerpt("alpha beta gamma delta", 15)).toBe("alpha beta…");
    expect(shortExcerpt("unbrokenword", 6)).toBe("unbrok…");
  });

  test("renders raw markdown posts into sanitized HTML and metadata", () => {
    const rendered = renderPost({
      slug: "hello",
      date: "2026-12-02",
      markdown: "# Hello Title\n\nParagraph content.\n\n<script>alert(1)</script>",
    });

    expect(rendered.title).toBe("Hello Title");
    expect(rendered.excerpt).toBe("Paragraph content.");
    expect(rendered.html).not.toContain("<script>");
    expect(rendered.html).toContain("&lt;script&gt;");
    expect(rendered.readingMinutes).toBeGreaterThanOrEqual(1);
  });

  test("exposes all rendered posts from @ilovecode33/blog-posts", () => {
    expect(POSTS.length).toBeGreaterThan(0);
    const first = POSTS[0];
    expect(findPost(first.slug)).toEqual(first);
    expect(findPost(undefined)).toBeUndefined();
    expect(findPost("does-not-exist")).toBeUndefined();
  });
});
