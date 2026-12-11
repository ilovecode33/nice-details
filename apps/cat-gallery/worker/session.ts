import {
  clearCookie,
  createD1SessionStore,
  createSessionManager,
  isSecureRequest,
  parseCookie,
  serializeCookie,
  type SessionManager,
} from "@ilovecode33/auth-passkey";
import type { Env } from "./types";

/**
 * Browser sessions for the admin API. A session token is random, stored
 * only as its SHA-256 hash (table `admin_sessions`), and carried by an
 * HttpOnly cookie — the raw ADMIN_TOKEN (used by scripts via Bearer) never
 * lives in browser storage. Sessions are minted by Bearer-token exchange
 * (`POST /api/admin/session`) or by exchanging a one-time auth-gatekeeper
 * code (`/auth/callback`). Storage/crypto/cookie primitives are shared
 * with the portal via @ilovecode33/auth-passkey.
 */
export const SESSION_COOKIE = "cat_admin_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export const SESSION_MAX_AGE_SEC = Math.floor(SESSION_TTL_MS / 1000);

function manager(env: Env): SessionManager {
  return createSessionManager(createD1SessionStore(env.DB, "admin_sessions"), SESSION_TTL_MS);
}

export async function createSession(env: Env): Promise<string> {
  return (await manager(env).create()).token;
}

export async function isSessionValid(env: Env, token: string): Promise<boolean> {
  return manager(env).validate(token);
}

export async function revokeSession(env: Env, token: string): Promise<void> {
  return manager(env).revoke(token);
}

export function sessionTokenFromRequest(request: Request): string | null {
  return parseCookie(request.headers.get("cookie"), SESSION_COOKIE);
}

export function sessionCookie(token: string, secure: boolean): string {
  return serializeCookie(SESSION_COOKIE, token, { secure, maxAgeSec: SESSION_MAX_AGE_SEC });
}

export function clearSessionCookie(secure: boolean): string {
  return clearCookie(SESSION_COOKIE, secure);
}

export { isSecureRequest };

/**
 * CSRF guard for cookie-authenticated mutations: browsers always send an
 * Origin on fetch POSTs, so a present-but-foreign Origin is rejected.
 * Bearer-authenticated requests (scripts) are unaffected.
 */
export function hasForeignOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  return origin !== new URL(request.url).origin;
}
