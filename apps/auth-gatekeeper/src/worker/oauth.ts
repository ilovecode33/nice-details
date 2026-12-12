import {
  AuthorizationError,
  CimdFetchError,
  OAuthAuthorizationServer,
  type OAuthHelpers,
  type ValidatedAccessToken,
} from "@cloudflare/workers-oauth-provider";
import { ADMIN_HANDLE, type Env } from "./env";
import { renderConsentPage } from "./oauthPage";
import { isPortalSessionValid, portalSessionToken } from "./sessions";

/**
 * OAuth authorization server role, hosted by the gatekeeper Worker.
 *
 * The portal already owns sign-in (passkeys + recovery token), so it is
 * also the right home for the authorization-server role of
 * `@cloudflare/workers-oauth-provider`: discovery, dynamic client
 * registration, token issuance/refresh/revocation, and grant storage
 * (KV, hashed at rest by the library) live here; each app's protected
 * resource (today cat-gallery's `/mcp`) validates tokens by calling
 * `validateOAuthToken` over the existing service binding. One issuer
 * can serve many resources — `resources` is derived from the issuer
 * origin by the pairing rules below (production domain pair,
 * workers.dev sibling swap, localhost dev ports).
 *
 * `/authorize` is ours: parse the request with the library, require a
 * portal session (unauthenticated browsers go through the portal SPA
 * login and return here afterwards), then run the library's
 * browser-bound consent flow (`beginConsent`/`approveConsent`/
 * `completeAuthorization`). Scopes are opaque strings to this server —
 * each resource defines its own catalogue (`upload`/`manage` today).
 */

export interface GatekeeperAuthProps {
  userId: string;
}

export const OAUTH_SCOPES_SUPPORTED = ["upload", "manage", "offline_access"];
const ACCESS_TOKEN_TTL_SEC = 3600;
const REFRESH_TOKEN_TTL_SEC = 365 * 24 * 3600;
const REMEMBERED_CONSENT_MAX_AGE_SEC = 365 * 24 * 3600;

function swapWorkerLabel(hostname: string, from: string, to: string): string | undefined {
  const labels = hostname.split(".");
  if (labels.length < 3 || labels.at(-2) !== "workers" || labels.at(-1) !== "dev") {
    return undefined;
  }
  const index = labels.findIndex((label) => label === from || label.startsWith(`${from}-`));
  if (index === -1) return undefined;
  labels[index] = labels[index].replace(from, to);
  return labels.join(".");
}

/** The protected resource paired with an issuer origin (cat-gallery `/mcp` today). */
export function pairedResourceForIssuer(issuer: string): string {
  const url = new URL(issuer);
  if (url.hostname === "auth.ilovecode33.fyi") return "https://cat.ilovecode33.fyi/mcp";
  if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
    // Canonicalize loopback spelling: resource matching is string-strict
    // in the library, and clients reach the resource via either name.
    const port = url.port === "3204" ? "3203" : url.port;
    return `${url.protocol}//localhost${port ? `:${port}` : ""}/mcp`;
  }
  const swapped = swapWorkerLabel(url.hostname, "auth-gatekeeper", "cat-gallery");
  if (swapped) return `https://${swapped}/mcp`;
  return `${url.origin}/mcp`;
}

/** The issuer paired with a protected-resource URL (inverse of `pairedResourceForIssuer`). */
export function pairedIssuerForResource(resource: string): string {
  const url = new URL(resource);
  if (url.hostname === "cat.ilovecode33.fyi") return "https://auth.ilovecode33.fyi";
  if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
    const port = url.port === "3203" ? "3204" : url.port;
    return `${url.protocol}//localhost${port ? `:${port}` : ""}`;
  }
  const swapped = swapWorkerLabel(url.hostname, "cat-gallery", "auth-gatekeeper");
  if (swapped) return `https://${swapped}`;
  return url.origin;
}

const serversByIssuer = new Map<string, OAuthAuthorizationServer<Env>>();

export function getAuthorizationServer(env: Env, issuer: string): OAuthAuthorizationServer<Env> {
  const existing = serversByIssuer.get(issuer);
  if (existing) return existing;
  const resource = pairedResourceForIssuer(issuer);
  const server = new OAuthAuthorizationServer<Env>({
    issuer,
    resources: [resource],
    defaultResource: resource,
    scopesSupported: OAUTH_SCOPES_SUPPORTED,
    accessTokenTTL: ACCESS_TOKEN_TTL_SEC,
    refreshTokenTTL: REFRESH_TOKEN_TTL_SEC,
    clientRegistrationEndpoint: "/oauth/register",
    clientIdMetadataDocumentEnabled: true,
  });
  serversByIssuer.set(issuer, server);
  return server;
}

/** Paths the library serves itself (discovery, token, registration, revocation). */
export function isOAuthServerPath(pathname: string): boolean {
  return (
    pathname === "/oauth/token" ||
    pathname === "/oauth/register" ||
    pathname === "/oauth/revoke" ||
    pathname.startsWith("/.well-known/oauth-authorization-server")
  );
}

export function handleOAuthServerFetch(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
): Promise<Response> {
  const issuer = new URL(request.url).origin;
  return getAuthorizationServer(env, issuer).fetch(request, env, ctx);
}

/** Service-binding RPC surface used by resource servers (`WorkerEntrypoint.validateToken`). */
export function validateOAuthToken(
  env: Env,
  resource: string,
  token: string,
): Promise<ValidatedAccessToken<GatekeeperAuthProps> | null> {
  const issuer = pairedIssuerForResource(resource);
  return getAuthorizationServer(env, issuer).validateToken(resource, token, env);
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Render-or-redirect error handling per the library's consent contract:
 * redirect only when the error carries a ready-made safe `redirectTo`
 * (client + exact redirect URI already validated); expected validation
 * failures render locally; anything else is a bug/outage and surfaces.
 */
function authorizeErrorResponse(error: unknown): Response {
  if (error instanceof AuthorizationError && error.redirectTo) {
    return Response.redirect(error.redirectTo, 302);
  }
  if (error instanceof AuthorizationError) {
    return new Response(escapeHtml(error.description), {
      status: 400,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
  if (error instanceof CimdFetchError) {
    return new Response("This app could not be verified.", {
      status: 400,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
  throw error;
}

async function hasPortalSession(request: Request, env: Env): Promise<boolean> {
  const token = portalSessionToken(request);
  if (!token) return false;
  try {
    return await isPortalSessionValid(env.DB, token);
  } catch {
    return false;
  }
}

function rememberOptions(
  env: Env,
): { secret: string; subject: string; maxAgeSeconds: number } | undefined {
  const secret = env.CONSENT_SECRET;
  if (!secret || secret.length < 32) return undefined;
  return { secret, subject: ADMIN_HANDLE, maxAgeSeconds: REMEMBERED_CONSENT_MAX_AGE_SEC };
}

/**
 * `GET|POST /authorize` — sign-in gate (portal session), consent page,
 * and completion via the library helpers. Unauthenticated browsers are
 * sent to the portal SPA login with `return_to` pointing back here; the
 * SPA redirects back after sign-in (see App.tsx no-app return handling).
 */
export async function handleOAuthAuthorize(request: Request, env: Env): Promise<Response> {
  const oauth: OAuthHelpers = getAuthorizationServer(env, new URL(request.url).origin).getOAuthApi(
    env,
  );
  const remember = rememberOptions(env);
  try {
    // POST: the consent form posts only the single-use handle (the
    // authorization request itself is stored server-side by
    // beginConsent) — there are no authorize query params to parse.
    if (request.method === "POST") {
      if (!(await hasPortalSession(request, env))) {
        return new Response("Your session expired — reopen the authorization link to continue.", {
          status: 401,
          headers: { "content-type": "text/plain; charset=utf-8" },
        });
      }
      const form = await request.formData().catch(() => null);
      if (!form) {
        return new Response("Expected a consent form submission.", { status: 400 });
      }
      const handle = typeof form.get("handle") === "string" ? (form.get("handle") as string) : "";
      if (form.get("decision") !== "approve") {
        const denied = await oauth.denyConsent(request, handle);
        const headers = new Headers(denied.headers);
        headers.set("location", denied.redirectTo);
        return new Response(null, { status: 302, headers });
      }
      const approved = await oauth.approveConsent(request, handle, {
        scope: form.getAll("scope").map(String),
        ...(remember ? { remember } : {}),
      });
      const { redirectTo } = await oauth.completeAuthorization({
        request: approved.request,
        userId: ADMIN_HANDLE,
        metadata: { app: "cat-gallery" },
        scope: approved.request.scope,
        props: { userId: ADMIN_HANDLE } satisfies GatekeeperAuthProps,
      });
      const headers = new Headers(approved.headers);
      headers.set("location", redirectTo);
      return new Response(null, { status: 302, headers });
    }

    if (request.method !== "GET") {
      return new Response("Method not allowed", { status: 405 });
    }
    const authRequest = await oauth.parseAuthRequest(request);

    if (!(await hasPortalSession(request, env))) {
      const url = new URL(request.url);
      const returnTo = `${url.pathname}${url.search}`;
      return new Response(null, {
        status: 302,
        headers: { location: `/login?return_to=${encodeURIComponent(returnTo)}` },
      });
    }

    if (remember) {
      const remembered = await oauth
        .isConsentRemembered(request, authRequest, remember)
        .catch(() => false);
      if (remembered) {
        const { redirectTo } = await oauth.completeAuthorization({
          request: authRequest,
          userId: ADMIN_HANDLE,
          metadata: { app: "cat-gallery" },
          scope: authRequest.scope,
          props: { userId: ADMIN_HANDLE } satisfies GatekeeperAuthProps,
        });
        return Response.redirect(redirectTo, 302);
      }
    }

    const details = await oauth.describeConsent(authRequest);
    const consent = await oauth.beginConsent(authRequest);
    const headers = new Headers(consent.headers);
    headers.set("content-type", "text/html; charset=utf-8");
    return new Response(renderConsentPage(details, consent.handle), { headers });
  } catch (error) {
    return authorizeErrorResponse(error);
  }
}

export interface OAuthGrantDto {
  id: string;
  clientId: string;
  clientName: string;
  scope: string[];
  createdAt: number;
  expiresAt: number | null;
  resource: string | null;
}

/** List the portal owner's grants (management UI). Client names resolved best-effort. */
export async function handleListOAuthGrants(env: Env, issuer: string): Promise<Response> {
  const oauth = getAuthorizationServer(env, issuer).getOAuthApi(env);
  const [grants, clients] = await Promise.all([
    oauth.listUserGrants(ADMIN_HANDLE, { limit: 100 }),
    oauth.listClients({ limit: 100 }).catch(() => null),
  ]);
  const names = new Map(
    (clients?.items ?? []).map((c) => [c.clientId, c.clientName ?? c.clientId]),
  );
  const dto: OAuthGrantDto[] = grants.items.map((grant) => ({
    id: grant.id,
    clientId: grant.clientId,
    clientName: names.get(grant.clientId) ?? grant.clientId,
    scope: grant.scope,
    createdAt: grant.createdAt,
    expiresAt: grant.expiresAt ?? null,
    resource: Array.isArray(grant.resource)
      ? (grant.resource[0] ?? null)
      : (grant.resource ?? null),
  }));
  return Response.json({ grants: dto });
}

/** Revoke one grant: every token minted under it dies immediately. */
export async function handleRevokeOAuthGrant(
  env: Env,
  issuer: string,
  id: string,
): Promise<Response> {
  const oauth = getAuthorizationServer(env, issuer).getOAuthApi(env);
  try {
    await oauth.revokeGrant(id, ADMIN_HANDLE);
  } catch {
    return Response.json({ error: "grant_not_found" }, { status: 404 });
  }
  return Response.json({ ok: true });
}
