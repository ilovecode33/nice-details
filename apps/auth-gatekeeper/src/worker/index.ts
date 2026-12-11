/**
 * Unified auth gatekeeper portal.
 *
 * One login front door for every app in the repo:
 *
 *  1. An app with no session sends the browser here:
 *     `GET /login?app=<app-id>&return_to=<relative-path>`
 *  2. The user signs in with a passkey (primary) or the portal recovery
 *     token (bootstrap/fallback). Passkey ceremonies run through
 *     @ilovecode33/auth-passkey; credentials are bound to THIS origin.
 *  3. The portal issues a one-time code and redirects to the app's
 *     callback: `<app-origin>/auth/callback?code=…&return_to=…`.
 *  4. The app exchanges the code server-to-server at
 *     `POST /api/gatekeeper/exchange` (app secret required, code single-use,
 *     2-minute TTL) and mints its own session cookie.
 *
 * Portal sessions (for passkey enrollment/revocation only) are separate
 * cookies on this origin; app sessions never touch portal state.
 */
import { PasskeyError } from "@ilovecode33/auth-passkey";
import { issueLoginCode, consumeLoginCode } from "./codes";
import { clearCookie, serializeCookie, timingSafeEqual } from "./crypto";
import type { Env } from "./env";
import { ADMIN_HANDLE } from "./env";
import { gatekeeperFor } from "./passkey";
import { appSecret, callbackUrl, findApp, parseAppsFromEnv, validateReturnTo } from "./registry";
import {
  createPortalSession,
  isPortalSessionValid,
  isSecureRequest,
  PORTAL_SESSION_COOKIE,
  portalSessionToken,
  revokePortalSession,
  SESSION_MAX_AGE_SEC,
} from "./sessions";

function json(data: unknown, init?: ResponseInit): Response {
  return Response.json(data, init);
}

function jsonError(message: string, status: number): Response {
  return Response.json({ error: message }, { status });
}

async function jsonBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const parsed: unknown = await request.json();
    return typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function sessionResponse(
  request: Request,
  body: Record<string, unknown>,
  token: string,
  init?: ResponseInit,
): Response {
  const headers = new Headers(init?.headers);
  headers.append(
    "set-cookie",
    serializeCookie(PORTAL_SESSION_COOKIE, token, {
      secure: isSecureRequest(request),
      maxAgeSec: SESSION_MAX_AGE_SEC,
    }),
  );
  return Response.json(body, { ...init, headers });
}

async function requirePortalSession(request: Request, env: Env): Promise<boolean> {
  const token = portalSessionToken(request);
  return token ? isPortalSessionValid(env.DB, token) : false;
}

async function issueRedirect(
  request: Request,
  env: Env,
  appId: unknown,
  returnToRaw: unknown,
): Promise<Response> {
  const app = findApp(parseAppsFromEnv(env), typeof appId === "string" ? appId : null);
  if (!app) return jsonError("unknown_app", 400);
  const returnTo = validateReturnTo(returnToRaw, "/admin");
  const code = await issueLoginCode(env.DB, app.id, ADMIN_HANDLE, returnTo);
  return json({ redirect: callbackUrl(app, code, returnTo) });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method;

    if (method === "GET" && pathname === "/healthz") return json({ ok: true });

    try {
      // --- Portal session probe (management UI) ---
      if (pathname === "/api/me" && method === "GET") {
        return (await requirePortalSession(request, env))
          ? json({ authenticated: true })
          : jsonError("unauthorized", 401);
      }

      // --- Recovery-token sign-in (bootstrap + fallback) ---
      if (pathname === "/api/auth/token" && method === "POST") {
        if (!env.AUTH_ADMIN_TOKEN) {
          return Response.json(
            {
              error: "auth_not_configured",
              hint: "set the AUTH_ADMIN_TOKEN secret on the gatekeeper",
            },
            { status: 503 },
          );
        }
        const body = await jsonBody(request);
        const token = typeof body?.token === "string" ? body.token : "";
        if (!token || !timingSafeEqual(token, env.AUTH_ADMIN_TOKEN)) {
          return jsonError("unauthorized", 401);
        }
        const sessionToken = await createPortalSession(env.DB);
        if (typeof body?.app === "string" && body.app) {
          const app = findApp(parseAppsFromEnv(env), body.app);
          if (!app) return jsonError("unknown_app", 400);
          const returnTo = validateReturnTo(body.return_to ?? body.returnTo, "/admin");
          const code = await issueLoginCode(env.DB, app.id, ADMIN_HANDLE, returnTo);
          return sessionResponse(
            request,
            { authenticated: true, redirect: callbackUrl(app, code, returnTo) },
            sessionToken,
          );
        }
        return sessionResponse(request, { authenticated: true }, sessionToken);
      }

      // --- Continue an existing portal session into an app (one-time code) ---
      if (pathname === "/api/auth/continue" && method === "POST") {
        if (!(await requirePortalSession(request, env))) return jsonError("unauthorized", 401);
        const body = await jsonBody(request);
        return issueRedirect(request, env, body?.app, body?.returnTo ?? body?.return_to);
      }

      // --- Passkey login (public; usernameless/discoverable) ---
      if (pathname === "/api/passkey/login/options" && method === "GET") {
        return json(await gatekeeperFor(request, env).authenticationOptions());
      }
      if (pathname === "/api/passkey/login/verify" && method === "POST") {
        const body = await jsonBody(request);
        if (!body || typeof body.challenge !== "string") return jsonError("invalid_body", 400);
        await gatekeeperFor(request, env).verifyAuthentication(body.response, body.challenge);
        if (typeof body.app === "string" && body.app) {
          return issueRedirect(request, env, body.app, body.returnTo ?? body.return_to);
        }
        const sessionToken = await createPortalSession(env.DB);
        return sessionResponse(request, { authenticated: true }, sessionToken);
      }

      // --- Passkey management (portal session required) ---
      if (pathname === "/api/passkey/register/options" && method === "GET") {
        if (!(await requirePortalSession(request, env))) return jsonError("unauthorized", 401);
        return json(await gatekeeperFor(request, env).registrationOptions("ilovecode33 admin"));
      }
      if (pathname === "/api/passkey/register/verify" && method === "POST") {
        if (!(await requirePortalSession(request, env))) return jsonError("unauthorized", 401);
        const body = await jsonBody(request);
        if (!body || typeof body.challenge !== "string") return jsonError("invalid_body", 400);
        const saved = await gatekeeperFor(request, env).verifyRegistration(
          body.response,
          body.challenge,
          typeof body.label === "string" ? body.label : "",
        );
        return json({
          credential: {
            id: saved.id,
            label: saved.label,
            createdAt: saved.createdAt,
            lastUsedAt: saved.lastUsedAt,
          },
        });
      }
      if (pathname === "/api/passkeys" && method === "GET") {
        if (!(await requirePortalSession(request, env))) return jsonError("unauthorized", 401);
        const credentials = await gatekeeperFor(request, env).listCredentials();
        return json({
          credentials: credentials.map((c) => ({
            id: c.id,
            label: c.label,
            createdAt: c.createdAt,
            lastUsedAt: c.lastUsedAt,
            transports: c.transports,
          })),
        });
      }
      const revokeMatch = pathname.match(/^\/api\/passkeys\/([^/]+)$/);
      if (revokeMatch && method === "DELETE") {
        if (!(await requirePortalSession(request, env))) return jsonError("unauthorized", 401);
        await gatekeeperFor(request, env).revokeCredential(decodeURIComponent(revokeMatch[1]));
        return json({ ok: true });
      }
      if (pathname === "/api/auth/logout" && method === "POST") {
        const token = portalSessionToken(request);
        if (token) await revokePortalSession(env.DB, token);
        const headers = new Headers();
        headers.append("set-cookie", clearCookie(PORTAL_SESSION_COOKIE, isSecureRequest(request)));
        return Response.json({ ok: true }, { headers });
      }

      // --- Server-to-server code exchange (client app secret required) ---
      if (pathname === "/api/gatekeeper/exchange" && method === "POST") {
        const body = await jsonBody(request);
        const appId = typeof body?.appId === "string" ? body.appId : null;
        const app = findApp(parseAppsFromEnv(env), appId);
        const secret = app ? appSecret(env, app) : undefined;
        const presented = typeof body?.clientSecret === "string" ? body.clientSecret : "";
        if (!app || !secret || !timingSafeEqual(presented, secret)) {
          console.error("exchange diagnostics", {
            reason: !app ? "unknown_app" : !secret ? "no_stored_secret" : "secret_mismatch",
            presentedLen: presented.length,
            storedLen: secret?.length ?? 0,
          });
          return jsonError("exchange_failed", 401);
        }
        const code = typeof body?.code === "string" ? body.code : "";
        const consumed = code ? await consumeLoginCode(env.DB, code) : null;
        if (!consumed || consumed.appId !== app.id) {
          console.error("exchange diagnostics", {
            reason: !consumed ? "code_not_consumable" : "app_mismatch",
            codeLen: code.length,
          });
          return jsonError("exchange_failed", 401);
        }
        return json({ ok: true, userHandle: consumed.userHandle, returnTo: consumed.returnTo });
      }
    } catch (error) {
      if (error instanceof PasskeyError) {
        return jsonError(error.code, 400);
      }
      console.error("gatekeeper route failed", pathname, error);
      return jsonError("internal_error", 500);
    }

    if (pathname.startsWith("/api/")) return jsonError("not_found", 404);
    // Everything else is the built SPA (login page), served from assets.
    return env.ASSETS.fetch(request);
  },
};
