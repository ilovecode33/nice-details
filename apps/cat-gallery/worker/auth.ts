import { timingSafeEqual } from "@ilovecode33/auth-passkey";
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

export type AuthorizationVia = "bearer" | "session" | null;

/**
 * Full admin authorization: a valid Bearer token, or a valid browser
 * session cookie (minted by token exchange or a gatekeeper code exchange).
 * Fail closed when nothing valid is presented.
 */
export async function authorize(request: Request, env: Env): Promise<AuthorizationVia> {
  if (isBearerAuthorized(request, env)) return "bearer";
  const sessionToken = sessionTokenFromRequest(request);
  if (sessionToken) {
    try {
      if (await isSessionValid(env, sessionToken)) return "session";
    } catch {
      // Session table unavailable (migrations not applied): fail closed on
      // the cookie path; Bearer auth above is unaffected.
    }
  }
  return null;
}
