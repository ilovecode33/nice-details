import { createServerLogger } from "@ilovecode33/telemetry";
import { getPostDetail, listPostSummaries } from "./posts";

interface Env {
  POSTHOG_KEY?: string;
  POSTHOG_HOST?: string;
  APP_ENV?: string;
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const CACHE_HEADERS = {
  "Cache-Control": "public, max-age=60, s-maxage=300",
};

function decodeSlug(rawSegment: string): string | null {
  try {
    return decodeURIComponent(rawSegment);
  } catch {
    return null;
  }
}

async function handleRequest(request: Request): Promise<Response> {
  const url = new URL(request.url);

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    return Response.json(
      { error: "Method not allowed" },
      { status: 405, headers: { ...CORS_HEADERS, Allow: "GET, HEAD, OPTIONS" } },
    );
  }

  if (url.pathname === "/health") {
    return Response.json({ ok: true }, { headers: CORS_HEADERS });
  }

  if (url.pathname === "/posts" || url.pathname === "/posts/") {
    return Response.json(
      { posts: listPostSummaries() },
      { headers: { ...CORS_HEADERS, ...CACHE_HEADERS } },
    );
  }

  if (url.pathname.startsWith("/posts/")) {
    const rest = url.pathname.slice("/posts/".length);
    if (!rest || rest.includes("/")) {
      return Response.json({ error: "Not found" }, { status: 404, headers: CORS_HEADERS });
    }

    const isRawMarkdown = rest.endsWith(".md");
    const rawSlug = isRawMarkdown ? rest.slice(0, -3) : rest;
    const slug = decodeSlug(rawSlug);
    if (!slug) {
      return Response.json({ error: "Invalid slug" }, { status: 400, headers: CORS_HEADERS });
    }

    const post = getPostDetail(slug);
    if (!post) {
      return Response.json({ error: "Post not found" }, { status: 404, headers: CORS_HEADERS });
    }

    if (isRawMarkdown) {
      return new Response(post.markdown, {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          ...CACHE_HEADERS,
          "Content-Type": "text/markdown; charset=utf-8",
        },
      });
    }

    return Response.json(post, { headers: { ...CORS_HEADERS, ...CACHE_HEADERS } });
  }

  return Response.json({ error: "Not found" }, { status: 404, headers: CORS_HEADERS });
}

export default {
  async fetch(request: Request, env: Env = {}, ctx?: ExecutionContext): Promise<Response> {
    try {
      return await handleRequest(request);
    } catch (error) {
      createServerLogger({
        namespace: "blog-api",
        apiKey: env.POSTHOG_KEY,
        host: env.POSTHOG_HOST,
        environment: env.APP_ENV,
        hostname: new URL(request.url).hostname,
        waitUntil: ctx ? (promise) => ctx.waitUntil(promise) : undefined,
      }).error("blog-api request failed", error, { pathname: new URL(request.url).pathname });
      throw error;
    }
  },
} satisfies ExportedHandler<Env>;
