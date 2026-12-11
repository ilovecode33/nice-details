/**
 * Static-gallery Worker: serves the built SPA from assets and the gallery
 * manifest from R2 at /api/gallery.json. Images themselves are served
 * directly from the bucket's public domain, never through this Worker.
 */

interface R2ObjectBody {
  body: ReadableStream;
  httpEtag: string;
}

interface Env {
  GALLERY_BUCKET: {
    get(key: string): Promise<R2ObjectBody | null>;
  };
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
}

const EMPTY_MANIFEST = {
  version: 1,
  title: "",
  subtitle: "",
  generatedAt: new Date(0).toISOString(),
  images: [],
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/gallery.json") {
      const object = await env.GALLERY_BUCKET.get("manifest.json");
      if (!object) {
        return Response.json(EMPTY_MANIFEST, {
          headers: { "cache-control": "public, max-age=60" },
        });
      }
      return new Response(object.body, {
        headers: {
          "content-type": "application/json",
          "cache-control": "public, max-age=60, stale-while-revalidate=86400",
          etag: object.httpEtag,
        },
      });
    }

    if (url.pathname.startsWith("/api/")) {
      return Response.json({ error: "not_found" }, { status: 404 });
    }

    return env.ASSETS.fetch(request);
  },
};
