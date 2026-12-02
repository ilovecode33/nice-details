import { describe, expect, test } from "vitest";
import { extractFrontmatter, findRawPostIn, parseRawPost, sortRawPosts } from "./frontmatter";

describe("extractFrontmatter", () => {
  test("parses leading YAML key-value frontmatter and returns the Markdown body", () => {
    const result = extractFrontmatter(
      '---\ndate: "2026-12-02"\nslug: custom\n---\n\n# Title\nBody',
    );
    expect(result.attributes).toEqual({ date: "2026-12-02", slug: "custom" });
    expect(result.body).toBe("# Title\nBody");
  });

  test("handles sources without frontmatter", () => {
    const result = extractFrontmatter("# Plain Heading\n\nBody");
    expect(result.attributes).toEqual({});
    expect(result.body).toBe("# Plain Heading\n\nBody");
  });

  test("ignores malformed frontmatter lines without colons", () => {
    const result = extractFrontmatter("---\ninvalid-line\ndate: 2026-12-02\n---\nBody");
    expect(result.attributes).toEqual({ date: "2026-12-02" });
  });
});

describe("parseRawPost & helpers", () => {
  test("defaults slug to filename and allows frontmatter slug override", () => {
    const direct = parseRawPost("first-post", "---\ndate: 2026-12-02\n---\n# Hello");
    expect(direct).toEqual({ slug: "first-post", date: "2026-12-02", markdown: "# Hello" });

    const overridden = parseRawPost(
      "file-name",
      "---\ndate: 2026-12-01\nslug: route-slug\n---\n# Second",
    );
    expect(overridden.slug).toBe("route-slug");
  });

  test("rejects posts without a valid YYYY-MM-DD date", () => {
    expect(() => parseRawPost("bad", "# Missing date")).toThrow("missing a valid YYYY-MM-DD date");
    expect(() => parseRawPost("bad", "---\ndate: not-a-date\n---\n# Bad")).toThrow(
      "missing a valid YYYY-MM-DD date",
    );
  });

  test("sorts newest-first and looks up by slug", () => {
    const sorted = sortRawPosts([
      { slug: "older", date: "2026-12-01", markdown: "# Older" },
      { slug: "newer", date: "2026-12-02", markdown: "# Newer" },
    ]);
    expect(sorted.map((item) => item.slug)).toEqual(["newer", "older"]);
    expect(findRawPostIn(sorted, "older")?.date).toBe("2026-12-01");
    expect(findRawPostIn(sorted, undefined)).toBeUndefined();
  });
});
