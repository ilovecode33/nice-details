import { timingSafeEqual } from "@ilovecode33/auth-passkey";
import { renderConsentPage } from "./oauthPage";
import {
  consumeOAuthCode,
  createOAuthClient,
  createOAuthCode,
  createOAuthGrant,
  getOAuthClient,
  issueOAuthTokens,
  normalizeOAuthScope,
  OAUTH_SCOPES,
  revokeOAuthToken,
  rotateOAuthRefreshToken,
  verifyClientSecret,
  type OAuthClient,
} from "./oauthStore";
import { hasForeignOrigin, isSessionValid, sessionTokenFromRequest } from "./session";
import type { Env } from "./types";

/**
 * OAuth 2.0 authorization server for the MCP endpoint (authorization
 * code + PKCE, RFC 8414 discovery, RFC 9728 protected-resource metadata,
 * RFC 7591 dynamic client registration, RFC 7009 revocation).
 *
 * Why: a Bearer `cgk_` key works, but getting it into an MCP client's
 * secret store is a manual copy-paste. With OAuth the client discovers
 * this server from the `/mcp` 401's `resource_metadata`, registers
 * itself (DCR), sends the user's browser here to `/oauth/authorize`,
 * the user approves at the consent page behind their existing passkey
 * session, and the client exchanges the code for tokens automatically.
 * Tokens carry the same upload/manage scopes as API keys and are
 * validated by the same `authorizeDetailed` path; grants are revocable
 * in /admin ("Authorized apps"). Public clients (PKCE, no secret) are
 * the default; confidential clients (secret issued at registration)
 * must authenticate at the token endpoint.
 */

const GRANT_TYPES = ["authorization_code", "refresh_token"] as const;
const AUTH_METHODS = ["none", "client_secret_basic", "client_secret_post"] as const;

function oauthError(status: number, error: string, description?: string): Response {
  return Response.json(
    { error, ...(description ? { error_description: description } : {}) },
    { status },
  );
}

function jsonNoStore(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { "cache-control": "no-store", pragma: "no-cache" },
  });
}

function originOf(request: Request): string {
  return new URL(request.url).origin;
}

/**
 * Browser portal URL serving this deployment, for the unauthenticated
 * authorize redirect. Mirrors the frontend's derivation (workers.dev
 * sibling swap) plus the production domain pair and the local dev ports
 * (cat-gallery :3203 ↔ gatekeeper :3204).
 */
export function derivePortalUrl(requestUrl: string): string | undefined {
  const { hostname } = new URL(requestUrl);
  if (hostname === "cat.ilovecode33.fyi") return "https://auth.ilovecode33.fyi";
  if (hostname === "localhost" || hostname === "127.0.0.1") return "http://localhost:3204";
  const labels = hostname.split(".");
  if (labels.length < 3 || labels.at(-2) !== "workers" || labels.at(-1) !== "dev") {
    return undefined;
  }
  const workerIndex = labels.findIndex(
    (label) => label === "cat-gallery" || label.startsWith("cat-gallery-"),
  );
  if (workerIndex === -1) return undefined;
  labels[workerIndex] = labels[workerIndex].replace("cat-gallery", "auth-gatekeeper");
  return `https://${labels.join(".")}`;
}

export function handleOAuthMetadata(request: Request): Response {
  const origin = originOf(request);
  return jsonNoStore({
    issuer: origin,
    authorization_endpoint: `${origin}/oauth/authorize`,
    token_endpoint: `${origin}/oauth/token`,
    registration_endpoint: `${origin}/oauth/register`,
    revocation_endpoint: `${origin}/oauth/revoke`,
    response_types_supported: ["code"],
    grant_types_supported: [...GRANT_TYPES],
    code_challenge_methods_supported: ["S256"],
    scopes_supported: [...OAUTH_SCOPES],
    token_endpoint_auth_methods_supported: [...AUTH_METHODS],
    revocation_endpoint_auth_methods_supported: [...AUTH_METHODS],
  });
}

export function handleProtectedResource(request: Request): Response {
  const origin = originOf(request);
  return jsonNoStore({
    resource: `${origin}/mcp`,
    authorization_servers: [origin],
    scopes_supported: [...OAUTH_SCOPES],
    bearer_methods_supported: ["header"],
  });
}

/** Registered redirect URIs: https anywhere, or http on loopback only; no fragments. */
export function isValidRedirectUri(raw: unknown): raw is string {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > 512) return false;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.hash) return false;
  if (url.protocol === "https:") return true;
  return (
    url.protocol === "http:" &&
    (url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "[::1]")
  );
}

export async function handleOAuthRegister(request: Request, env: Env): Promise<Response> {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") {
    return oauthError(400, "invalid_client_metadata", "expected a JSON body");
  }
  const redirectUris = body.redirect_uris;
  if (
    !Array.isArray(redirectUris) ||
    redirectUris.length === 0 ||
    redirectUris.length > 5 ||
    !redirectUris.every(isValidRedirectUri)
  ) {
    return oauthError(
      400,
      "invalid_redirect_uri",
      "redirect_uris must be 1–5 absolute https (or loopback http) URIs without fragments",
    );
  }
  const grantTypes = Array.isArray(body.grant_types) ? body.grant_types : [...GRANT_TYPES];
  if (
    grantTypes.some((g) => !(GRANT_TYPES as readonly string[]).includes(g as string)) ||
    !grantTypes.includes("authorization_code")
  ) {
    return oauthError(
      400,
      "invalid_client_metadata",
      "grant_types must include authorization_code",
    );
  }
  const responseTypes = Array.isArray(body.response_types) ? body.response_types : ["code"];
  if (responseTypes.length !== 1 || responseTypes[0] !== "code") {
    return oauthError(400, "invalid_client_metadata", 'response_types must be exactly ["code"]');
  }
  const authMethod =
    body.token_endpoint_auth_method === undefined ? "none" : body.token_endpoint_auth_method;
  if (!(AUTH_METHODS as readonly string[]).includes(authMethod as string)) {
    return oauthError(400, "invalid_client_metadata", "unsupported token_endpoint_auth_method");
  }
  const scopeRaw = typeof body.scope === "string" ? body.scope : null;
  if (scopeRaw !== null && normalizeOAuthScope(scopeRaw) === null) {
    return oauthError(400, "invalid_scope", "scope must be a subset of upload/manage");
  }
  const clientName =
    typeof body.client_name === "string" ? body.client_name.trim().slice(0, 100) : "";

  const { client, clientSecret } = await createOAuthClient(env, {
    clientName,
    redirectUris: redirectUris as string[],
    scope: scopeRaw,
    confidential: authMethod !== "none",
  });
  return jsonNoStore(
    {
      client_id: client.clientId,
      ...(clientSecret ? { client_secret: clientSecret } : {}),
      client_id_issued_at: Math.floor(Date.parse(client.createdAt) / 1000),
      client_name: client.clientName,
      redirect_uris: client.redirectUris,
      grant_types: grantTypes,
      response_types: responseTypes,
      token_endpoint_auth_method: authMethod,
      ...(client.scope ? { scope: client.scope } : {}),
    },
    201,
  );
}

interface AuthorizeParams {
  responseType: string | null;
  clientId: string | null;
  redirectUri: string | null;
  scopeRaw: string | null;
  state: string | null;
  codeChallenge: string | null;
  codeChallengeMethod: string | null;
}

function readAuthorizeParams(get: (name: string) => string | null): AuthorizeParams {
  return {
    responseType: get("response_type"),
    clientId: get("client_id"),
    redirectUri: get("redirect_uri"),
    scopeRaw: get("scope"),
    state: get("state"),
    codeChallenge: get("code_challenge"),
    codeChallengeMethod: get("code_challenge_method"),
  };
}

type AuthorizeValidation =
  | { client: OAuthClient; redirectUri: string; scope: "upload" | "manage" }
  | { errorResponse: Response };

function redirectError(redirectUri: string, error: string, state: string | null): Response {
  const url = new URL(redirectUri);
  url.searchParams.set("error", error);
  if (state) url.searchParams.set("state", state);
  return new Response(null, { status: 302, headers: { location: url.toString() } });
}

/**
 * Validate authorize parameters. Client/redirect problems are answered
 * directly (never redirect to an unvalidated URI); everything after
 * that redirects back with `?error=` per spec.
 */
async function validateAuthorizeParams(
  env: Env,
  params: AuthorizeParams,
): Promise<AuthorizeValidation> {
  if (!params.clientId)
    return { errorResponse: oauthError(400, "invalid_request", "missing client_id") };
  const client = await getOAuthClient(env, params.clientId);
  if (!client) return { errorResponse: oauthError(400, "invalid_client", "unknown client_id") };
  if (!params.redirectUri || !client.redirectUris.includes(params.redirectUri)) {
    return {
      errorResponse: oauthError(
        400,
        "invalid_request",
        "redirect_uri is not registered for this client",
      ),
    };
  }
  const redirectUri = params.redirectUri;
  if (params.responseType !== "code") {
    return { errorResponse: redirectError(redirectUri, "unsupported_response_type", params.state) };
  }
  if (params.codeChallengeMethod !== "S256" || !params.codeChallenge) {
    return { errorResponse: redirectError(redirectUri, "invalid_request", params.state) };
  }
  const scope = normalizeOAuthScope(params.scopeRaw);
  if (scope === null) {
    return { errorResponse: redirectError(redirectUri, "invalid_scope", params.state) };
  }
  return { client, redirectUri, scope };
}

async function hasAdminSession(request: Request, env: Env): Promise<boolean> {
  const token = sessionTokenFromRequest(request);
  if (!token) return false;
  try {
    return await isSessionValid(env, token);
  } catch {
    return false;
  }
}

export async function handleOAuthAuthorize(request: Request, env: Env): Promise<Response> {
  if (request.method === "GET") {
    const url = new URL(request.url);
    const params = readAuthorizeParams((name) => url.searchParams.get(name));
    const validation = await validateAuthorizeParams(env, params);
    if ("errorResponse" in validation) return validation.errorResponse;

    if (!(await hasAdminSession(request, env))) {
      // Send the browser through the passkey portal; it returns to this
      // exact authorize URL via /auth/callback?return_to=<this path>.
      const returnTo = `${url.pathname}${url.search}`;
      const portal = derivePortalUrl(request.url);
      if (!portal) {
        // Unknown host shape: sign in at /admin (its own session works
        // here too), then reopen the authorization link.
        return new Response(null, { status: 302, headers: { location: "/admin" } });
      }
      const loginUrl = `${portal}/login?app=cat-gallery&return_to=${encodeURIComponent(returnTo)}`;
      return new Response(null, { status: 302, headers: { location: loginUrl } });
    }
    return new Response(
      renderConsentPage({
        clientName: validation.client.clientName,
        clientId: validation.client.clientId,
        redirectUri: validation.redirectUri,
        requestedScope: params.scopeRaw ?? "",
        selectedScope: validation.scope,
        state: params.state,
        codeChallenge: params.codeChallenge ?? "",
        codeChallengeMethod: params.codeChallengeMethod ?? "S256",
      }),
      {
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
          "content-security-policy":
            "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'",
        },
      },
    );
  }

  if (request.method !== "POST") {
    return oauthError(405, "invalid_request", "method not allowed");
  }
  const form = await request.formData().catch(() => null);
  if (!form) return oauthError(400, "invalid_request", "expected form-encoded body");
  if (hasForeignOrigin(request)) return oauthError(403, "invalid_request", "origin mismatch");
  if (!(await hasAdminSession(request, env))) {
    return oauthError(401, "login_required", "sign in first, then reopen the authorization link");
  }
  const params = readAuthorizeParams((name) => {
    const value = form.get(name);
    return typeof value === "string" ? value : null;
  });
  const validation = await validateAuthorizeParams(env, params);
  if ("errorResponse" in validation) return validation.errorResponse;

  if (form.get("decision") !== "approve") {
    return redirectError(validation.redirectUri, "access_denied", params.state);
  }
  const consentScope = normalizeOAuthScope(
    typeof form.get("consent_scope") === "string" ? (form.get("consent_scope") as string) : null,
  );
  if (consentScope === null) {
    return redirectError(validation.redirectUri, "invalid_scope", params.state);
  }
  const grantId = await createOAuthGrant(env, {
    clientId: validation.client.clientId,
    scope: consentScope,
  });
  const code = await createOAuthCode(env, {
    grantId,
    clientId: validation.client.clientId,
    redirectUri: validation.redirectUri,
    scope: consentScope,
    codeChallenge: params.codeChallenge ?? "",
  });
  const location = new URL(validation.redirectUri);
  location.searchParams.set("code", code);
  if (params.state) location.searchParams.set("state", params.state);
  return new Response(null, { status: 302, headers: { location: location.toString() } });
}

function basicClientAuth(request: Request): { id: string; secret: string } | null {
  const header = request.headers.get("authorization") ?? "";
  if (!header.toLowerCase().startsWith("basic ")) return null;
  try {
    const decoded = atob(header.slice(6).trim());
    const separator = decoded.indexOf(":");
    if (separator === -1) return null;
    return {
      id: decodeURIComponent(decoded.slice(0, separator)),
      secret: decodeURIComponent(decoded.slice(separator + 1)),
    };
  } catch {
    return null;
  }
}

/**
 * Authenticate the client at token/revoke endpoints. Returns the client
 * or an error response. Confidential clients must present their secret
 * (Basic or POST body); public clients authenticate by client_id only
 * and rely on PKCE.
 */
async function authenticateClient(
  env: Env,
  request: Request,
  formClientId: string | null,
  formClientSecret: string | null,
): Promise<OAuthClient | Response> {
  const basic = basicClientAuth(request);
  const clientId = basic?.id ?? formClientId;
  if (!clientId) return oauthError(401, "invalid_client", "missing client_id");
  const client = await getOAuthClient(env, clientId);
  if (!client) return oauthError(401, "invalid_client", "unknown client_id");
  if (client.hasSecret) {
    const presented = basic?.secret ?? formClientSecret;
    if (!presented || !(await verifyClientSecret(env, clientId, presented))) {
      return oauthError(401, "invalid_client", "client authentication failed");
    }
  } else if (basic && basic.secret && !timingSafeEqual(basic.secret, "")) {
    // A public client presenting a secret it was never issued: refuse
    // rather than silently downgrade the authentication.
    return oauthError(401, "invalid_client", "client authentication failed");
  }
  return client;
}

function tokenResponse(issued: {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  scope: string;
}): Response {
  return jsonNoStore({
    access_token: issued.accessToken,
    token_type: "Bearer",
    expires_in: issued.expiresIn,
    refresh_token: issued.refreshToken,
    scope: issued.scope,
  });
}

export async function handleOAuthToken(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return oauthError(405, "invalid_request", "method not allowed");
  const form = await request.formData().catch(() => null);
  if (!form) return oauthError(400, "invalid_request", "expected form-encoded body");
  const field = (name: string) => {
    const value = form.get(name);
    return typeof value === "string" && value ? value : null;
  };
  const clientOrError = await authenticateClient(
    env,
    request,
    field("client_id"),
    field("client_secret"),
  );
  if ("status" in clientOrError) return clientOrError;
  const client = clientOrError;

  const grantType = field("grant_type");
  if (grantType === "authorization_code") {
    const code = field("code");
    const redirectUri = field("redirect_uri");
    const verifier = field("code_verifier");
    if (!code || !redirectUri || !verifier) {
      return oauthError(
        400,
        "invalid_request",
        "code, redirect_uri and code_verifier are required",
      );
    }
    const consumed = await consumeOAuthCode(env, {
      code,
      clientId: client.clientId,
      redirectUri,
      codeVerifier: verifier,
    });
    if ("error" in consumed) return oauthError(400, "invalid_grant", consumed.error);
    const issued = await issueOAuthTokens(env, {
      grantId: consumed.grantId,
      clientId: client.clientId,
      scope: consumed.scope,
    });
    return tokenResponse(issued);
  }
  if (grantType === "refresh_token") {
    const refreshToken = field("refresh_token");
    if (!refreshToken) return oauthError(400, "invalid_request", "refresh_token is required");
    const rotated = await rotateOAuthRefreshToken(env, {
      refreshToken,
      clientId: client.clientId,
    });
    if ("error" in rotated) return oauthError(400, "invalid_grant", rotated.error);
    return tokenResponse(rotated);
  }
  return oauthError(
    400,
    "unsupported_grant_type",
    "grant_type must be authorization_code or refresh_token",
  );
}

export async function handleOAuthRevoke(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return oauthError(405, "invalid_request", "method not allowed");
  const form = await request.formData().catch(() => null);
  if (!form) return oauthError(400, "invalid_request", "expected form-encoded body");
  const field = (name: string) => {
    const value = form.get(name);
    return typeof value === "string" && value ? value : null;
  };
  const token = field("token");
  if (!token) return oauthError(400, "invalid_request", "token is required");
  const clientOrError = await authenticateClient(
    env,
    request,
    field("client_id"),
    field("client_secret"),
  );
  if ("status" in clientOrError) return clientOrError;
  await revokeOAuthToken(env, token).catch(() => undefined);
  // RFC 7009: 200 even when the token was unknown/already invalid.
  return jsonNoStore({});
}
