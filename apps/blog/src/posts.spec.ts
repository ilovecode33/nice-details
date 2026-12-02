import { describe, expect, test, vi } from "vitest";
import { fetchAndRenderPost, fetchPostSummaries, renderFetchedPost } from "./posts";

describe("blog API client and renderer", () => {
  test("renders a fetched markdown detail payload into sanitized HTML", () => {
    const rendered = renderFetchedPost({
      slug: "hello",
      date: "2026-12-02",
      title: "",
      markdown: "# Hello Title\n\nParagraph ==key point=={accent}.\n\n<script>alert(1)</script>",
    });

    expect(rendered.title).toBe("Hello Title");
    expect(rendered.excerpt).toBe("Paragraph key point.");
    expect(rendered.html).toContain('data-highlight-color="var(--accent)"');
    expect(rendered.html).toContain("<mark");
    expect(rendered.html).not.toContain("<script>");
    expect(rendered.html).toContain("&lt;script&gt;");
    expect(rendered.readingMinutes).toBeGreaterThanOrEqual(1);
  });

  test("fetches article summaries from /posts and rejects invalid responses", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      expect(String(input)).toBe("https://api.example.com/posts");
      return Response.json({
        posts: [
          {
            slug: "bun-today",
            date: "2026-12-01",
            title: "What Bun can do today",
            excerpt: "Summary text",
            readingMinutes: 5,
          },
        ],
      });
    });

    const list = await fetchPostSummaries({
      baseUrl: "https://api.example.com/",
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    expect(list).toHaveLength(1);
    expect(list[0].slug).toBe("bun-today");

    await expect(
      fetchPostSummaries({
        baseUrl: "https://api.example.com",
        fetchImpl: (async () => new Response("err", { status: 500 })) as unknown as typeof fetch,
      }),
    ).rejects.toThrow();

    await expect(
      fetchPostSummaries({
        baseUrl: "https://api.example.com",
        fetchImpl: (async () => Response.json({})) as unknown as typeof fetch,
      }),
    ).rejects.toThrow();
  });

  test("fetches and renders a post by slug, returns null on 404, and rejects errors", async () => {
    const okFetch = vi.fn(async (input: RequestInfo | URL) => {
      expect(String(input)).toBe("https://api.example.com/posts/hello%20world");
      return Response.json({
        slug: "hello world",
        date: "2026-12-02",
        title: "Hello",
        markdown: "# Hello\n\nBody paragraph.",
      });
    });

    const rendered = await fetchAndRenderPost("hello world", {
      baseUrl: "https://api.example.com",
      fetchImpl: okFetch as unknown as typeof fetch,
    });
    expect(rendered?.title).toBe("Hello");
    expect(rendered?.html).toContain("Body paragraph.");

    const missing = await fetchAndRenderPost("missing", {
      baseUrl: "https://api.example.com",
      fetchImpl: (async () =>
        new Response("Not found", { status: 404 })) as unknown as typeof fetch,
    });
    expect(missing).toBeNull();

    await expect(
      fetchAndRenderPost("err", {
        baseUrl: "https://api.example.com",
        fetchImpl: (async () => new Response("fail", { status: 502 })) as unknown as typeof fetch,
      }),
    ).rejects.toThrow();

    await expect(
      fetchAndRenderPost("bad-shape", {
        baseUrl: "https://api.example.com",
        fetchImpl: (async () => Response.json({ slug: "bad-shape" })) as unknown as typeof fetch,
      }),
    ).rejects.toThrow();
  });
});
