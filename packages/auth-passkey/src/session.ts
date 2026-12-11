/**
 * Shared session + cookie/crypto primitives for Worker auth surfaces.
 *
 * Sessions are random tokens carried by HttpOnly cookies; only their
 * SHA-256 hashes are stored (one row per session: token_hash + expiry).
 * The D1 store takes the table name from the caller (validated, since it is
 * interpolated into SQL), so portal and app sessions share one tested
 * implementation without sharing tables.
 *
 * Why SHA-256 in the post-quantum era: tokens here are 256-bit random
 * values, hashed for storage. Grover's algorithm only halves preimage
 * security (~2^128 quantum operations) and collision resistance stays
 * ~2^85 — both far beyond any foreseeable quantum computer, and the
 * hashed artifacts (session tokens, 2-minute login codes) expire long
 * before such a machine could exist. The genuine post-quantum exposure
 * in this system is signature forgery against passkey public keys
 * (ECDSA), which FIDO/ML-DSA migration addresses separately; swapping
 * the hash would not change that calculus.
 */

export async function sha256Hex(data: string | Uint8Array): Promise<string> {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

/** Cryptographically random token (base64url). Persist only its hash. */
export function randomToken(byteLength = 32): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(byteLength)));
}

/** Constant-time string compare for secrets. */
export function timingSafeEqual(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

export function parseCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=") || null;
  }
  return null;
}

export function serializeCookie(
  name: string,
  value: string,
  opts: { secure: boolean; maxAgeSec: number },
): string {
  const parts = [
    `${name}=${value}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${opts.maxAgeSec}`,
  ];
  if (opts.secure) parts.push("Secure");
  return parts.join("; ");
}

export function clearCookie(name: string, secure: boolean): string {
  return serializeCookie(name, "", { secure, maxAgeSec: 0 });
}

export function isSecureRequest(request: Request): boolean {
  return new URL(request.url).protocol === "https:";
}

export interface SessionStore {
  insert(tokenHash: string, expiresAt: string): Promise<void>;
  findExpiry(tokenHash: string): Promise<string | null>;
  delete(tokenHash: string): Promise<void>;
}

const TABLE_NAME_PATTERN = /^[a-z][a-z0-9_]*$/;

/** D1-backed session store for a `(token_hash, expires_at)` table. */
export function createD1SessionStore(db: D1Database, table: string): SessionStore {
  if (!TABLE_NAME_PATTERN.test(table)) {
    throw new Error(`Invalid session table name: ${table}`);
  }
  return {
    async insert(tokenHash, expiresAt) {
      await db
        .prepare(`INSERT INTO ${table} (token_hash, expires_at) VALUES (?, ?)`)
        .bind(tokenHash, expiresAt)
        .run();
    },
    async findExpiry(tokenHash) {
      const row = await db
        .prepare(`SELECT expires_at FROM ${table} WHERE token_hash = ?`)
        .bind(tokenHash)
        .first<{ expires_at: string }>();
      return row?.expires_at ?? null;
    },
    async delete(tokenHash) {
      await db.prepare(`DELETE FROM ${table} WHERE token_hash = ?`).bind(tokenHash).run();
    },
  };
}

export interface SessionManager {
  create(): Promise<{ token: string; expiresAt: string }>;
  validate(token: string): Promise<boolean>;
  revoke(token: string): Promise<void>;
}

export function createSessionManager(
  store: SessionStore,
  ttlMs: number,
  now: () => number = Date.now,
): SessionManager {
  return {
    async create() {
      const token = randomToken(32);
      const expiresAt = new Date(now() + ttlMs).toISOString();
      await store.insert(await sha256Hex(token), expiresAt);
      return { token, expiresAt };
    },
    async validate(token) {
      const expiresAt = await store.findExpiry(await sha256Hex(token));
      return Boolean(expiresAt && Date.parse(expiresAt) > now());
    },
    async revoke(token) {
      await store.delete(await sha256Hex(token));
    },
  };
}
