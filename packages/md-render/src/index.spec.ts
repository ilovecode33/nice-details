import { describe, expect, test } from "vitest";
import {
  countWords,
  extractDocumentTitle,
  renderMarkdown,
  renderMarkdownDocument,
  resolveHighlightColor,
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

  test("strips highlight markup from excerpts and headings cleanly", () => {
    const doc = renderMarkdownDocument(
      "# Title\n\n==Key takeaway=={accent} without markup noise.\n\n## ==Core=={success} section",
    );
    expect(doc.excerpt).toBe("Key takeaway without markup noise.");
    expect(doc.headings).toEqual([{ level: 2, text: "Core section", id: "core-section" }]);

    const summary = summarizeMarkdown("# Title\n\n==Fast=={#0ea5e9} installs.");
    expect(summary.excerpt).toBe("Fast installs.");
    expect(countWords("one ==two=={accent} three")).toBe(3);
  });
});

describe("highlight syntax", () => {
  test("renders default and nested inline highlights without hardcoded colors", () => {
    const html = renderMarkdown("Keep ==**clear** boundaries== and ==`typed` configs==.");
    expect(html).toContain("<mark><strong>clear</strong> boundaries</mark>");
    expect(html).toContain("<mark><code>typed</code> configs</mark>");
  });

  test("applies specified theme tokens and explicit CSS colors via --md-highlight", () => {
    const themed = renderMarkdown("Use ==theme accent=={accent} or ==ok=={success}.");
    expect(themed).toContain(
      '<mark data-highlight-color="var(--accent)" style="--md-highlight:var(--accent);background-color:color-mix(in srgb, var(--md-highlight) 22%, transparent)">theme accent</mark>',
    );
    expect(themed).toContain('data-highlight-color="var(--success)"');

    const literal = renderMarkdown(
      "Literal ==gold=={gold}, ==hex=={#0ea5e9}, and ==alpha=={rgba(14, 165, 233, 0.25)}.",
    );
    expect(literal).toContain('data-highlight-color="gold"');
    expect(literal).toContain(
      "background-color:color-mix(in srgb, var(--md-highlight) 22%, transparent)",
    );
    expect(literal).toContain('data-highlight-color="#0ea5e9"');
    expect(literal).toContain(
      '<mark data-highlight-color="rgba(14, 165, 233, 0.25)" style="--md-highlight:rgba(14, 165, 233, 0.25);background-color:var(--md-highlight)">alpha</mark>',
    );
  });

  test("validates and drops unsafe highlight color expressions", () => {
    expect(resolveHighlightColor(undefined)).toBeUndefined();
    expect(resolveHighlightColor("--brand-soft")).toBe("var(--brand-soft)");
    expect(resolveHighlightColor("var( --accent-tint )")).toBe("var(--accent-tint)");
    expect(resolveHighlightColor("#f59f")).toBe("#f59f");
    expect(resolveHighlightColor("#f59e0b40")).toBe("#f59e0b40");
    expect(resolveHighlightColor("oklch(0.7 0.15 160 / 0.25)")).toBe("oklch(0.7 0.15 160 / 0.25)");
    expect(resolveHighlightColor("red; background-image: url(x)")).toBeUndefined();
    expect(resolveHighlightColor("expression(alert(1))")).toBeUndefined();
    expect(resolveHighlightColor("rgb(1, 2, 3")).toBeUndefined();
    expect(resolveHighlightColor("rgb(1, 2))")).toBeUndefined();

    const unsafe = renderMarkdown("Safe ==fallback=={red;background:url(x)}.");
    expect(unsafe).toContain("<mark>fallback</mark>");
    expect(unsafe).not.toContain("background:url");
  });

  test("ignores comparisons, code spans, spaced delimiters, blank lines, and escapes", () => {
    const html = renderMarkdown(
      "Check a === b, a == b, == spaced ==, `==code==`, ==across\n\nparagraph==, and \\==escaped==.",
    );
    expect(html).not.toContain("<mark>");

    const wrapped = renderMarkdown("Wrap ==across a\nsoft break=={accent} cleanly.");
    expect(wrapped).toContain(
      '<mark data-highlight-color="var(--accent)" style="--md-highlight:var(--accent);background-color:color-mix(in srgb, var(--md-highlight) 22%, transparent)">across a\nsoft break</mark>',
    );
  });
});
