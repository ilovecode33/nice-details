/**
 * Cat gallery Worker — the whole backend, in one deployable unit:
 *
 *  - GET  /api/gallery.json     manifest generated from the D1 catalog
 *                               (falls back to a legacy bucket manifest.json)
 *  - GET  /v1/<id>/<hash>.webp  variant objects from R2, immutable caching
 *                               (skipped when PUBLIC_BASE_URL points straight at the bucket)
 *  - /api/admin/*               token-authenticated upload/manage API
 *  - everything else            the built SPA (assets binding)
 *
 * Image processing (resize, WebP encode, EXIF strip) happens on the
 * client — browser admin page or the local bulk script — so the Worker
 * needs no paid image-transformation plan and the catalog in D1 is the
 * single source of truth for what the public gallery shows.
 */
import { isAdminConfigured, isAuthorized } from "./auth";
import { getSettings, listPhotos, setSettings } from "./catalog";
import { buildManifest, type GallerySettings } from "./manifest";
import { createPhoto, patchPhoto, purgePhoto, trashPhoto } from "./photos";
import type { Env } from "./types";

function baseUrl(request: Request, env: Env): string {
  const configured = env.PUBLIC_BASE_URL?.replace(/\/$/, "");
  return configured || new URL(request.url).origin;
}

async function galleryManifest(request: Request, env: Env): Promise<Response> {
  const headers = { "cache-control": "public, max-age=60, stale-while-revalidate=86400" };
  try {
    const [photos, settings] = await Promise.all([listPhotos(env, false), getSettings(env)]);
    return Response.json(buildManifest(photos, settings, baseUrl(request, env)), { headers });
  } catch {
    // Catalog unavailable (e.g. migrations not applied yet): keep the
    // public gallery alive from a legacy script-uploaded manifest.json.
    const legacy = await env.GALLERY_BUCKET.get("manifest.json").catch(() => null);
    if (legacy) {
      return new Response(legacy.body, {
        headers: { ...headers, "content-type": "application/json", etag: legacy.httpEtag },
      });
    }
    return Response.json(
      buildManifest([], { title: env.GALLERY_TITLE ?? "", subtitle: "" }, baseUrl(request, env)),
      { headers },
    );
  }
}

async function serveVariant(request: Request, env: Env): Promise<Response> {
  const key = new URL(request.url).pathname.slice(1);
  const object = await env.GALLERY_BUCKET.get(key);
  if (!object) return Response.json({ error: "not_found" }, { status: 404 });
  return new Response(object.body, {
    headers: {
      "content-type": "image/webp",
      "cache-control": "public, max-age=31536000, immutable",
      etag: object.httpEtag,
    },
  });
}

async function adminRoute(request: Request, env: Env, pathname: string): Promise<Response> {
  if (pathname === "/api/admin/me") {
    if (!isAdminConfigured(env)) {
      return Response.json(
        {
          error: "admin_not_configured",
          hint: "set the ADMIN_TOKEN secret (wrangler secret put ADMIN_TOKEN)",
        },
        { status: 503 },
      );
    }
    if (!isAuthorized(request, env))
      return Response.json({ error: "unauthorized" }, { status: 401 });
    return Response.json({ ok: true });
  }

  if (!isAuthorized(request, env)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    if (pathname === "/api/admin/photos" && request.method === "GET") {
      const trashed = new URL(request.url).searchParams.get("trashed") === "1";
      return Response.json({ photos: await listPhotos(env, trashed) });
    }
    if (pathname === "/api/admin/photos" && request.method === "POST") {
      return createPhoto(request, env);
    }
    if (pathname === "/api/admin/settings" && request.method === "GET") {
      return Response.json({ settings: await getSettings(env) });
    }
    if (pathname === "/api/admin/settings" && request.method === "PUT") {
      const body = (await request.json().catch(() => null)) as Partial<GallerySettings> | null;
      const current = await getSettings(env);
      const settings: GallerySettings = {
        title: typeof body?.title === "string" ? body.title : current.title,
        subtitle: typeof body?.subtitle === "string" ? body.subtitle : current.subtitle,
      };
      await setSettings(env, settings);
      return Response.json({ settings });
    }

    const photoMatch = pathname.match(/^\/api\/admin\/photos\/([^/]+)(\/(trash|restore|purge))?$/);
    if (photoMatch) {
      const id = decodeURIComponent(photoMatch[1]);
      const action = photoMatch[3];
      if (action === "trash" && request.method === "POST") return trashPhoto(env, id, true);
      if (action === "restore" && request.method === "POST") return trashPhoto(env, id, false);
      if (action === "purge" && request.method === "POST") return purgePhoto(env, id);
      if (!action && request.method === "PATCH") return patchPhoto(request, env, id);
      if (!action && request.method === "DELETE") return trashPhoto(env, id, true);
    }
  } catch (error) {
    console.error("admin route failed", pathname, error);
    return Response.json(
      {
        error: "database_unavailable",
        hint: "run: bunx wrangler d1 migrations apply cat-gallery --remote",
      },
      { status: 503 },
    );
  }

  return Response.json({ error: "not_found" }, { status: 404 });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);

    if (pathname === "/api/gallery.json") return galleryManifest(request, env);
    if (pathname.startsWith("/api/admin/")) return adminRoute(request, env, pathname);
    if (pathname.startsWith("/api/")) {
      return Response.json({ error: "not_found" }, { status: 404 });
    }
    if (pathname.startsWith("/v1/") && pathname.endsWith(".webp")) {
      return serveVariant(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
