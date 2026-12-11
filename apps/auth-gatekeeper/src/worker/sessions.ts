import {
  createD1SessionStore,
  createSessionManager,
  isSecureRequest,
  parseCookie,
  type SessionManager,
} from "@ilovecode33/auth-passkey";

/**
 * Portal-origin sessions, used only for passkey management (enroll/revoke)
 * after a recovery-token or passkey sign-in on the portal itself. Login to a
 * client app does not use these — it hands off a one-time code instead.
 * Storage/crypto/cookie primitives come from @ilovecode33/auth-passkey.
 */
export const PORTAL_SESSION_COOKIE = "auth_portal_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const SESSION_MAX_AGE_SEC = Math.floor(SESSION_TTL_MS / 1000);

function manager(db: D1Database): SessionManager {
  return createSessionManager(createD1SessionStore(db, "portal_sessions"), SESSION_TTL_MS);
}

export async function createPortalSession(db: D1Database): Promise<string> {
  return (await manager(db).create()).token;
}

export async function isPortalSessionValid(db: D1Database, token: string): Promise<boolean> {
  return manager(db).validate(token);
}

export async function revokePortalSession(db: D1Database, token: string): Promise<void> {
  return manager(db).revoke(token);
}

export function portalSessionToken(request: Request): string | null {
  return parseCookie(request.headers.get("cookie"), PORTAL_SESSION_COOKIE);
}

export { isSecureRequest };
