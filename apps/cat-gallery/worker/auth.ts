import { timingSafeEqual } from "@ilovecode33/auth-passkey";
import { validateApiKey, type ApiKeyScope } from "./apiKeys";
import { isSessionValid, sessionTokenFromRequest } from "./session";
import type { Env } from "./types";

/** Constant-time string compare for the admin token (shared with the portal). */
export { timingSafeEqual };

function presentedToken(request: Request): string | null {
  const authorization = request.headers.get("authorization") ?? "";
  if (authorization.toLowerCase().startsWith("bearer ")) {
    return authorization.slice(7).trim() || null;
  }
  return request.headers.get("x-admin-token");
}

/** The raw ADMIN_TOKEN presented via header (scripts/CLI). Null when absent. */
export function presentedBearerToken(request: Request): string | null {
  return presentedToken(request);
}

export function isAdminConfigured(env: Env): boolean {
  return Boolean(env.ADMIN_TOKEN);
}

/** Bearer-token authorization (scripts, and browser token->session exchange). */
export function isBearerAuthorized(request: Request, env: Env): boolean {
  if (!env.ADMIN_TOKEN) return false;
  const token = presentedToken(request);
  return token !== null && timingSafeEqual(token, env.ADMIN_TOKEN);
}

export type AuthorizationVia = "bearer" | "session" | "api-key" | "oauth" | null;

export interface Authorization {
  via: AuthorizationVia;
  /**
   * Scoped-credential scope (ephemeral API key; on `/mcp` also an OAuth
   * access token validated via the gatekeeper binding — `worker/mcp.ts`
   * constructs that `via: "oauth"` value itself); null for
   * full-strength bearer/session auth.
   */
  apiKeyScope: ApiKeyScope | null;
}

/**
 * Full admin authorization, resolved once (scope enforcement in
 * `worker/index.ts` needs the scoped credential's scope without a
 * second lookup): the primary `ADMIN_TOKEN` Bearer, a temporary scoped
 * API key Bearer (hashed in D1, see `apiKeys.ts`), or a valid browser
 * session cookie (minted by token exchange or a gatekeeper code
 * exchange). OAuth access tokens are validated only at `/mcp` (their
 * audience is the MCP resource), by the gatekeeper AS over the service
 * binding — see `worker/mcp.ts`.
 * Fail closed when nothing valid is presented.
 */
export async function authorizeDetailed(request: Request, env: Env): Promise<Authorization> {
  if (isBearerAuthorized(request, env)) return { via: "bearer", apiKeyScope: null };
  const presented = presentedToken(request);
  if (presented) {
    try {
      const key = await validateApiKey(env, presented);
      if (key) return { via: "api-key", apiKeyScope: key.scope };
    } catch {
      // Api-key table unavailable (migration 0003 not applied): fail
      // closed on the key path; other paths below are unaffected.
    }
  }
  const sessionToken = sessionTokenFromRequest(request);
  if (sessionToken) {
    try {
      if (await isSessionValid(env, sessionToken)) return { via: "session", apiKeyScope: null };
    } catch {
      // Session table unavailable (migrations not applied): fail closed on
      // the cookie path; Bearer auth above is unaffected.
    }
  }
  return { via: null, apiKeyScope: null };
}

export async function authorize(request: Request, env: Env): Promise<AuthorizationVia> {
  return (await authorizeDetailed(request, env)).via;
}
