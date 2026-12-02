import { describe, expect, test } from "vitest";
import {
  countWords,
  extractDocumentTitle,
  renderMarkdown,
  renderMarkdownDocument,
  slugify,
  summarizeMarkdown,
  truncateExcerpt,
} from "./index";

describe("renderMarkdown", () => {
  test("renders headings, emphasis, lists, and code", () => {
    const html = renderMarkdown(
      "# Title\n\nSome **bold** and *italic*.\n\n- one\n- two\n\n```ts\nconst a = 1;\n```",
    );

    expect(html).toContain('<h1 id="title">Title</h1>');
    expect(html).toContain("<strong>bold</strong>");
    expect(html).toContain("<em>italic</em>");
    expect(html).toContain("<li>one</li>");
    expect(html).toContain("<code");
  });

  test("supports GFM tables and task lists", () => {
    const html = renderMarkdown("| a | b |\n| - | - |\n| 1 | 2 |\n\n- [x] done\n- [ ] todo");
    expect(html).toContain("<table>");
    expect(html).toContain('type="checkbox"');
  });

  test("escapes raw HTML by default", () => {
    const html = renderMarkdown("Hello <script>alert(1)</script>");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });

  test("drops unsafe link and image schemes", () => {
    const html = renderMarkdown(
      "[bad](javascript:alert(1)) [good](https://example.com/a?b=1) ![img](data:text/html;base64,x) ![ok](/local.png)",
    );
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("data:text/html");
    expect(html).toContain('href="https://example.com/a?b=1"');
    expect(html).toContain('src="/local.png"');
  });

  test("adds unique ids to headings and escapes their text", () => {
    const html = renderMarkdown("## Setup\n\n## Setup\n\n## C++ & Go");
    expect(html).toContain('id="setup"');
    expect(html).toContain('id="setup-1"');
    expect(html).toContain('id="c-go"');
  });
});

describe("renderMarkdownDocument", () => {
  test("returns the outline, reading time, and excerpt", () => {
    const document = renderMarkdownDocument(
      [
        "# Bun today",
        "",
        "A short intro **paragraph** about the runtime.",
        "",
        "## Runtime",
        "",
        "Text",
        "",
        "### Details",
        "",
        "More text",
      ].join("\n"),
    );

    expect(document.html).toContain('<h1 id="bun-today">');
    expect(document.headings).toEqual([
      { level: 2, text: "Runtime", id: "runtime" },
      { level: 3, text: "Details", id: "details" },
    ]);
    expect(document.readingMinutes).toBe(1);
    expect(document.excerpt).toBe("A short intro paragraph about the runtime.");
  });

  test("counts words and reports at least one minute", () => {
    expect(countWords("one two three")).toBe(3);
    expect(renderMarkdownDocument("Hi").readingMinutes).toBe(1);
  });

  test("reads a long document as several minutes", () => {
    const paragraph = "word ".repeat(450);
    expect(renderMarkdownDocument(paragraph).readingMinutes).toBe(3);
  });
});

describe("slugify", () => {
  test("normalises text to an anchor", () => {
    expect(slugify("Hello, World!")).toBe("hello-world");
    expect(slugify("Bun 1.4 — what changed")).toBe("bun-14-what-changed");
    expect(slugify("  ")).toBe("");
  });
});

describe("determinism", () => {
  test("renders the same source identically", () => {
    const source = "## A\n\nText";
    expect(renderMarkdown(source)).toBe(renderMarkdown(source));
  });
});

describe("summarizeMarkdown helpers", () => {
  test("extracts document titles with fallback", () => {
    expect(extractDocumentTitle("# First Title\n\nBody", "slug")).toBe("First Title");
    expect(extractDocumentTitle("## Second only\n\nBody", "fallback")).toBe("fallback");
  });

  test("truncates excerpts at word boundaries or mid-word when unbroken", () => {
    expect(truncateExcerpt("short text", 50)).toBe("short text");
    expect(truncateExcerpt("alpha beta gamma delta", 15)).toBe("alpha beta…");
    expect(truncateExcerpt("unbrokenword", 6)).toBe("unbrok…");
  });

  test("summarizes markdown without HTML output", () => {
    const summary = summarizeMarkdown("# My Article\n\nAlpha **beta** intro.", {
      fallbackTitle: "fallback",
      maxExcerpt: 180,
    });
    expect(summary).toEqual({
      title: "My Article",
      readingMinutes: 1,
      excerpt: "Alpha beta intro.",
    });
  });
});
