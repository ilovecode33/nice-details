import type { Env } from "./types";

async function sha256Hex(data: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(data));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomToken(byteLength = 32): string {
  const bytes = crypto.getRandomValues(new Uint8Array(byteLength));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function parseCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=") || null;
  }
  return null;
}

/**
 * Browser sessions for the admin API. A session token is random, stored
 * only as its SHA-256 hash, and carried by an HttpOnly cookie — the raw
 * ADMIN_TOKEN (used by scripts via Bearer) never lives in browser storage.
 * Sessions are minted by Bearer-token exchange (`POST /api/admin/session`)
 * or by exchanging a one-time auth-gatekeeper code (`/auth/callback`).
 */
export const SESSION_COOKIE = "cat_admin_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export const SESSION_MAX_AGE_SEC = Math.floor(SESSION_TTL_MS / 1000);

export async function createSession(env: Env): Promise<string> {
  const token = randomToken(32);
  await env.DB.prepare("INSERT INTO admin_sessions (token_hash, expires_at) VALUES (?, ?)")
    .bind(await sha256Hex(token), new Date(Date.now() + SESSION_TTL_MS).toISOString())
    .run();
  return token;
}

export async function isSessionValid(env: Env, token: string): Promise<boolean> {
  const row = await env.DB.prepare("SELECT expires_at FROM admin_sessions WHERE token_hash = ?")
    .bind(await sha256Hex(token))
    .first<{ expires_at: string }>();
  return Boolean(row && Date.parse(row.expires_at) > Date.now());
}

export async function revokeSession(env: Env, token: string): Promise<void> {
  await env.DB.prepare("DELETE FROM admin_sessions WHERE token_hash = ?")
    .bind(await sha256Hex(token))
    .run();
}

export function sessionTokenFromRequest(request: Request): string | null {
  return parseCookie(request.headers.get("cookie"), SESSION_COOKIE);
}

export function sessionCookie(token: string, secure: boolean): string {
  const parts = [
    `${SESSION_COOKIE}=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${SESSION_MAX_AGE_SEC}`,
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function clearSessionCookie(secure: boolean): string {
  const parts = [`${SESSION_COOKIE}=`, "Path=/", "HttpOnly", "SameSite=Lax", "Max-Age=0"];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function isSecureRequest(request: Request): boolean {
  return new URL(request.url).protocol === "https:";
}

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
