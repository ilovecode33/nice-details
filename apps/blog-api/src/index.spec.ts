import { describe, expect, test, vi } from "vitest";
import worker from "./index";

describe("blog-api worker", () => {
  test("answers CORS preflight and health checks", async () => {
    const preflight = await worker.fetch(
      new Request("https://api.test/posts", { method: "OPTIONS" }),
    );
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get("Access-Control-Allow-Origin")).toBe("*");

    const health = await worker.fetch(new Request("https://api.test/health"));
    expect(health.status).toBe(200);
    expect(await health.json()).toEqual({ ok: true });
  });

  test("serves post summaries from /posts with cache and CORS headers", async () => {
    const response = await worker.fetch(new Request("https://api.test/posts"));
    expect(response.status).toBe(200);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(response.headers.get("Cache-Control")).toContain("max-age=60");

    const payload = (await response.json()) as {
      posts: Array<{ slug: string; title: string; date: string; readingMinutes: number }>;
    };
    expect(payload.posts.length).toBeGreaterThan(0);
    expect(payload.posts[0].slug).toBeTruthy();
    expect(payload.posts[0].title.length).toBeGreaterThan(0);
  });

  test("serves JSON and raw Markdown formats for a single post", async () => {
    const listRes = await worker.fetch(new Request("https://api.test/posts"));
    const { posts } = (await listRes.json()) as {
      posts: Array<{ slug: string; title: string }>;
    };
    const [latest] = posts;

    const jsonRes = await worker.fetch(new Request(`https://api.test/posts/${latest.slug}`));
    expect(jsonRes.status).toBe(200);
    const detail = (await jsonRes.json()) as { slug: string; markdown: string; html?: string };
    expect(detail.slug).toBe(latest.slug);
    expect(detail.markdown).toContain(`# ${latest.title}`);
    expect(detail.html).toBeUndefined();

    const mdRes = await worker.fetch(new Request(`https://api.test/posts/${latest.slug}.md`));
    expect(mdRes.status).toBe(200);
    expect(mdRes.headers.get("Content-Type")).toContain("text/markdown");
    expect(await mdRes.text()).toContain(`# ${latest.title}`);
  });

  test("returns 400, 404, and 405 cleanly for invalid requests", async () => {
    const invalidSlug = await worker.fetch(new Request("https://api.test/posts/%E0%A4%A"));
    expect(invalidSlug.status).toBe(400);

    const missingPost = await worker.fetch(new Request("https://api.test/posts/no-such-post"));
    expect(missingPost.status).toBe(404);

    const nested = await worker.fetch(new Request("https://api.test/posts/a/b"));
    expect(nested.status).toBe(404);

    const unknownRoute = await worker.fetch(new Request("https://api.test/unknown"));
    expect(unknownRoute.status).toBe(404);

    const wrongMethod = await worker.fetch(
      new Request("https://api.test/posts", { method: "POST" }),
    );
    expect(wrongMethod.status).toBe(405);
    expect(wrongMethod.headers.get("Allow")).toBe("GET, HEAD, OPTIONS");
  });

  test("logs and rethrows unexpected handler errors", async () => {
    vi.doMock("./posts", () => ({
      getPostDetail: () => {
        throw new Error("posts boom");
      },
      listPostSummaries: () => [],
    }));
    vi.resetModules();
    try {
      const mocked = (await import("./index")).default;
      await expect(
        mocked.fetch(new Request("https://api.test/posts/boom"), {}, {
          waitUntil: () => {},
        } as never),
      ).rejects.toThrow("posts boom");
    } finally {
      vi.doUnmock("./posts");
      vi.resetModules();
    }
  });
});
