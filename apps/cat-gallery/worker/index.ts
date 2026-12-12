/**
 * Cat gallery Worker — the whole backend, in one deployable unit:
 *
 *  - GET  /api/gallery.json     manifest generated from the D1 catalog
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
// Load before @ilovecode33/auth-passkey pulls in SimpleWebAuthn/@peculiar
// (tsyringe requires the reflect polyfill at module init).
import "reflect-metadata";
import { createServerLogger } from "@ilovecode33/telemetry";
import { authorize, isAdminConfigured, presentedBearerToken, timingSafeEqual } from "./auth";

const workerLogger = (env: Env) =>
  createServerLogger({
    namespace: "cat-gallery-worker",
    apiKey: env.POSTHOG_KEY,
    host: env.POSTHOG_HOST,
    environment: env.APP_ENV,
  });
import { handleAuthCallback } from "./callback";
import { clampGallerySpeed, getSettings, listPhotos, setSettings } from "./catalog";
import { buildManifest, etagMatches, manifestETag, type GallerySettings } from "./manifest";
import { attachOriginal, createPhoto, patchPhoto, purgePhoto, trashPhoto } from "./photos";
import {
  clearSessionCookie,
  createSession,
  hasForeignOrigin,
  isSecureRequest,
  revokeSession,
  sessionCookie,
  sessionTokenFromRequest,
} from "./session";
import type { Env } from "./types";

function baseUrl(request: Request, env: Env): string {
  const configured = env.PUBLIC_BASE_URL?.replace(/\/$/, "");
  return configured || new URL(request.url).origin;
}

async function galleryManifest(request: Request, env: Env): Promise<Response> {
  // No strong caching: the manifest must revalidate on every fetch so a
  // long-running display picks up uploads/settings changes promptly.
  // The ETag makes unchanged revalidation a bodyless 304.
  const cacheHeaders = { "cache-control": "public, max-age=0, must-revalidate" };
  let manifest: Record<string, unknown>;
  try {
    const [photos, settings] = await Promise.all([listPhotos(env, false), getSettings(env)]);
    manifest = buildManifest(photos, settings, baseUrl(request, env));
  } catch {
    // Catalog unavailable (e.g. migrations not applied yet): serve an
    // empty manifest rather than failing the public gallery.
    manifest = buildManifest(
      [],
      { title: env.GALLERY_TITLE ?? "", subtitle: "", speed: 1 },
      baseUrl(request, env),
    );
  }
  const etag = await manifestETag(manifest);
  const headers = { ...cacheHeaders, etag };
  if (etagMatches(request.headers.get("if-none-match"), etag)) {
    return new Response(null, { status: 304, headers });
  }
  return Response.json(manifest, { headers });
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

function notConfigured(): Response {
  return Response.json(
    {
      error: "admin_not_configured",
      hint: "set the ADMIN_TOKEN secret (bunx cf workers secrets update ADMIN_TOKEN --worker cat-gallery --type secret_text)",
    },
    { status: 503 },
  );
}

async function adminRoute(request: Request, env: Env, pathname: string): Promise<Response> {
  // Token -> session exchange: the browser presents the recovery/script
  // ADMIN_TOKEN once and receives an HttpOnly session cookie instead of
  // keeping the token in page storage.
  if (pathname === "/api/admin/session" && request.method === "POST") {
    if (!env.ADMIN_TOKEN) return notConfigured();
    let presented = presentedBearerToken(request);
    if (!presented) {
      const body = (await request.json().catch(() => null)) as { token?: unknown } | null;
      presented = typeof body?.token === "string" ? body.token : null;
    }
    if (!presented || !timingSafeEqual(presented, env.ADMIN_TOKEN)) {
      return Response.json({ error: "unauthorized" }, { status: 401 });
    }
    try {
      const token = await createSession(env);
      return Response.json(
        { ok: true },
        { headers: { "set-cookie": sessionCookie(token, isSecureRequest(request)) } },
      );
    } catch (error) {
      workerLogger(env).error("session creation failed", error);
      return Response.json(
        {
          error: "database_unavailable",
          hint: "run: bunx cf d1 migrations apply <database-id> --local --dir migrations",
        },
        { status: 503 },
      );
    }
  }

  if (pathname === "/api/admin/session" && request.method === "DELETE") {
    if (!(await authorize(request, env))) {
      return Response.json({ error: "unauthorized" }, { status: 401 });
    }
    const token = sessionTokenFromRequest(request);
    if (token) await revokeSession(env, token).catch(() => undefined);
    return Response.json(
      { ok: true },
      { headers: { "set-cookie": clearSessionCookie(isSecureRequest(request)) } },
    );
  }

  const via = await authorize(request, env);

  if (pathname === "/api/admin/me") {
    if (via) return Response.json({ ok: true });
    if (!isAdminConfigured(env)) return notConfigured();
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  if (!via) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  // Cookie-authenticated mutations must come from this origin (CSRF guard);
  // Bearer requests from scripts are exempt.
  if (
    via === "session" &&
    request.method !== "GET" &&
    request.method !== "HEAD" &&
    hasForeignOrigin(request)
  ) {
    return Response.json({ error: "origin_mismatch" }, { status: 403 });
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
        speed: typeof body?.speed === "number" ? clampGallerySpeed(body.speed) : current.speed,
      };
      await setSettings(env, settings);
      return Response.json({ settings });
    }

    const photoMatch = pathname.match(
      /^\/api\/admin\/photos\/([^/]+)(\/(trash|restore|purge|original))?$/,
    );
    if (photoMatch) {
      const id = decodeURIComponent(photoMatch[1]);
      const action = photoMatch[3];
      if (action === "original" && request.method === "POST")
        return attachOriginal(request, env, id);
      if (action === "trash" && request.method === "POST") return trashPhoto(env, id, true);
      if (action === "restore" && request.method === "POST") return trashPhoto(env, id, false);
      if (action === "purge" && request.method === "POST") return purgePhoto(env, id);
      if (!action && request.method === "PATCH") return patchPhoto(request, env, id);
      if (!action && request.method === "DELETE") return trashPhoto(env, id, true);
    }
  } catch (error) {
    workerLogger(env).error("admin route failed", error, { pathname });
    return Response.json(
      {
        error: "database_unavailable",
        hint: "run: bunx cf d1 migrations apply <database-id> --dir migrations",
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
    if (pathname === "/auth/callback") return handleAuthCallback(request, env);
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
