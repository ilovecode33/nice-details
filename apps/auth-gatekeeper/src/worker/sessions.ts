import { parseCookie, randomToken, sha256Hex } from "./crypto";

/**
 * Portal-origin sessions, used only for passkey management (enroll/revoke)
 * after a recovery-token or passkey sign-in on the portal itself. Login to a
 * client app does not use these — it hands off a one-time code instead.
 */
export const PORTAL_SESSION_COOKIE = "auth_portal_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const SESSION_MAX_AGE_SEC = Math.floor(SESSION_TTL_MS / 1000);

export async function createPortalSession(db: D1Database): Promise<string> {
  const token = randomToken(32);
  await db
    .prepare("INSERT INTO portal_sessions (token_hash, expires_at) VALUES (?, ?)")
    .bind(await sha256Hex(token), new Date(Date.now() + SESSION_TTL_MS).toISOString())
    .run();
  return token;
}

export async function isPortalSessionValid(db: D1Database, token: string): Promise<boolean> {
  const row = await db
    .prepare("SELECT expires_at FROM portal_sessions WHERE token_hash = ?")
    .bind(await sha256Hex(token))
    .first<{ expires_at: string }>();
  return Boolean(row && Date.parse(row.expires_at) > Date.now());
}

export async function revokePortalSession(db: D1Database, token: string): Promise<void> {
  await db
    .prepare("DELETE FROM portal_sessions WHERE token_hash = ?")
    .bind(await sha256Hex(token))
    .run();
}

export function portalSessionToken(request: Request): string | null {
  return parseCookie(request.headers.get("cookie"), PORTAL_SESSION_COOKIE);
}

export function isSecureRequest(request: Request): boolean {
  return new URL(request.url).protocol === "https:";
}
