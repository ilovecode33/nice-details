/**
 * Cat gallery Worker — the whole backend, in one deployable unit:
 *
 *  - GET  /api/gallery.json     manifest generated from the D1 catalog
 *  - GET  /v1/<id>/<hash>.webp  variant objects from R2, immutable caching
 *                               (skipped when PUBLIC_BASE_URL points straight at the bucket)
 *  - /api/admin/*               token-authenticated upload/manage API
 *  - POST /mcp                  remote MCP endpoint over the same admin
 *                               API (temporary cgk_ keys / ADMIN_TOKEN)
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
import { apiKeySatisfies, type ApiKeyScope } from "./apiKeys";
import { handleCreateApiKey, handleListApiKeys, handleRevokeApiKey } from "./apiKeyRoutes";
import {
  authorize,
  authorizeDetailed,
  isAdminConfigured,
  presentedBearerToken,
  timingSafeEqual,
} from "./auth";

const workerLogger = (env: Env) =>
  createServerLogger({
    namespace: "cat-gallery-worker",
    apiKey: env.POSTHOG_KEY,
    host: env.POSTHOG_HOST,
    environment: env.APP_ENV,
  });
import { handleAuthCallback } from "./callback";
import { handleMcp } from "./mcp";
import {
  handleOAuthAuthorize,
  handleOAuthMetadata,
  handleOAuthRegister,
  handleOAuthRevoke,
  handleOAuthToken,
  handleProtectedResource,
} from "./oauth";
import { handleListOAuthGrants, handleRevokeOAuthGrant } from "./oauthAdminRoutes";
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
    const sessionAuth = await authorize(request, env);
    if (!sessionAuth) {
      return Response.json({ error: "unauthorized" }, { status: 401 });
    }
    // A scoped credential (ephemeral api key / OAuth token) is not a
    // browser session: it must not mutate session state (key/grant
    // management and purge are likewise full-only).
    if (sessionAuth !== "bearer" && sessionAuth !== "session") {
      return Response.json({ error: "forbidden_scope" }, { status: 403 });
    }
    const token = sessionTokenFromRequest(request);
    if (token) await revokeSession(env, token).catch(() => undefined);
    return Response.json(
      { ok: true },
      { headers: { "set-cookie": clearSessionCookie(isSecureRequest(request)) } },
    );
  }

  const authz = await authorizeDetailed(request, env);
  const via = authz.via;
  /** Full-strength auth (primary token / browser session): every admin route. */
  const isFull = via === "bearer" || via === "session";
  /** Ephemeral-key scope check; full auth satisfies every requirement. */
  const satisfies = (required: ApiKeyScope): boolean =>
    isFull || (authz.apiKeyScope !== null && apiKeySatisfies(authz.apiKeyScope, required));
  const forbiddenScope = (): Response =>
    Response.json(
      {
        error: "forbidden_scope",
        hint: "this credential's scope does not allow this operation; mint a wider-scoped key in /admin or use the primary ADMIN_TOKEN",
      },
      { status: 403 },
    );

  if (pathname === "/api/admin/me") {
    if (via) {
      return Response.json({
        ok: true,
        via,
        ...(authz.apiKeyScope ? { scope: authz.apiKeyScope } : {}),
      });
    }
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
    // Temporary API keys: mint/list/revoke are full-auth-only, so a leaked
    // ephemeral key can never beget another key.
    if (pathname === "/api/admin/api-keys" && request.method === "GET") {
      if (!isFull) return forbiddenScope();
      return handleListApiKeys(env);
    }
    if (pathname === "/api/admin/api-keys" && request.method === "POST") {
      if (!isFull) return forbiddenScope();
      return handleCreateApiKey(request, env);
    }
    const apiKeyMatch = pathname.match(/^\/api\/admin\/api-keys\/([^/]+)$/);
    if (apiKeyMatch && request.method === "DELETE") {
      if (!isFull) return forbiddenScope();
      return handleRevokeApiKey(env, decodeURIComponent(apiKeyMatch[1]));
    }

    // OAuth grants ("Authorized apps"): list/revoke are full-auth-only,
    // so a scoped token can never revoke (or enumerate) other grants.
    if (pathname === "/api/admin/oauth/grants" && request.method === "GET") {
      if (!isFull) return forbiddenScope();
      return handleListOAuthGrants(env);
    }
    const grantMatch = pathname.match(/^\/api\/admin\/oauth\/grants\/([^/]+)$/);
    if (grantMatch && request.method === "DELETE") {
      if (!isFull) return forbiddenScope();
      return handleRevokeOAuthGrant(env, decodeURIComponent(grantMatch[1]));
    }

    if (pathname === "/api/admin/photos" && request.method === "GET") {
      if (!satisfies("manage")) return forbiddenScope();
      const trashed = new URL(request.url).searchParams.get("trashed") === "1";
      return Response.json({ photos: await listPhotos(env, trashed) });
    }
    if (pathname === "/api/admin/photos" && request.method === "POST") {
      if (!satisfies("upload")) return forbiddenScope();
      return createPhoto(request, env);
    }
    if (pathname === "/api/admin/settings" && request.method === "GET") {
      if (!satisfies("manage")) return forbiddenScope();
      return Response.json({ settings: await getSettings(env) });
    }
    if (pathname === "/api/admin/settings" && request.method === "PUT") {
      if (!satisfies("manage")) return forbiddenScope();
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
      if (action === "original" && request.method === "POST") {
        if (!satisfies("upload")) return forbiddenScope();
        return attachOriginal(request, env, id);
      }
      if (action === "trash" && request.method === "POST") {
        if (!satisfies("manage")) return forbiddenScope();
        return trashPhoto(env, id, true);
      }
      if (action === "restore" && request.method === "POST") {
        if (!satisfies("manage")) return forbiddenScope();
        return trashPhoto(env, id, false);
      }
      // Permanent delete is deliberately beyond every ephemeral scope.
      if (action === "purge" && request.method === "POST") {
        if (!isFull) return forbiddenScope();
        return purgePhoto(env, id);
      }
      if (!action && request.method === "PATCH") {
        if (!satisfies("manage")) return forbiddenScope();
        return patchPhoto(request, env, id);
      }
      if (!action && request.method === "DELETE") {
        if (!satisfies("manage")) return forbiddenScope();
        return trashPhoto(env, id, true);
      }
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
    if (pathname === "/mcp") return handleMcp(request, env);
    if (pathname === "/.well-known/oauth-authorization-server") {
      return handleOAuthMetadata(request);
    }
    if (pathname.startsWith("/.well-known/oauth-protected-resource")) {
      return handleProtectedResource(request);
    }
    if (pathname === "/oauth/register") return handleOAuthRegister(request, env);
    if (pathname === "/oauth/authorize") return handleOAuthAuthorize(request, env);
    if (pathname === "/oauth/token") return handleOAuthToken(request, env);
    if (pathname === "/oauth/revoke") return handleOAuthRevoke(request, env);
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
