import { randomToken, sha256Hex } from "@ilovecode33/auth-passkey";
import type { Env } from "./types";

/**
 * Temporary admin API keys (D1 table `admin_api_keys`).
 *
 * A key is a 256-bit random token with a cosmetic `cgk_` prefix; only its
 * SHA-256 hash is stored, so a database leak does not leak usable keys.
 * Keys are minted/revoked only from `/admin` (session or the primary
 * `ADMIN_TOKEN`) — an ephemeral key itself can never mint another key.
 *
 * Scopes (least privilege, enforced in `worker/index.ts`):
 *  - `upload` — create photos, attach originals (the MCP upload flow).
 *  - `manage` — upload plus list/patch/trash/restore/settings.
 * Neither scope can purge a photo permanently or manage keys.
 */

export type ApiKeyScope = "upload" | "manage";

export const API_KEY_SCOPES: readonly ApiKeyScope[] = ["upload", "manage"];

/**
 * Bounds for `expiresInHours` at mint time: 1 hour … 1 year. Long-lived
 * keys are allowed for the owner's own machines/agents, but stay
 * revocable per-key in /admin at any moment.
 */
export const API_KEY_MIN_EXPIRES_HOURS = 1;
export const API_KEY_MAX_EXPIRES_HOURS = 24 * 365;

export interface ApiKeySummary {
  id: string;
  label: string;
  scope: ApiKeyScope;
  createdAt: string;
  expiresAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
}

interface ApiKeyRow {
  id: string;
  label: string;
  scope: string;
  created_at: string;
  expires_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
}

export function isApiKeyScope(value: unknown): value is ApiKeyScope {
  return value === "upload" || value === "manage";
}

/** True when `scope` satisfies a route requiring `required` (`manage` ⊃ `upload`). */
export function apiKeySatisfies(scope: ApiKeyScope, required: ApiKeyScope): boolean {
  return scope === required || (required === "upload" && scope === "manage");
}

function rowToSummary(row: ApiKeyRow): ApiKeySummary {
  return {
    id: row.id,
    label: row.label,
    scope: isApiKeyScope(row.scope) ? row.scope : "upload",
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    lastUsedAt: row.last_used_at,
    revokedAt: row.revoked_at,
  };
}

export interface CreatedApiKey extends ApiKeySummary {
  /** Raw key — returned exactly once, at mint time. Never stored. */
  token: string;
}

/** Mint a key. `now` is injectable for deterministic specs. */
export async function createApiKey(
  env: Env,
  input: { label: string; scope: ApiKeyScope; expiresInHours: number },
  now: () => number = Date.now,
): Promise<CreatedApiKey> {
  const token = `cgk_${randomToken(32)}`;
  const tokenHash = await sha256Hex(token);
  const id = tokenHash.slice(0, 16);
  const createdAt = new Date(now()).toISOString();
  const expiresAt = new Date(now() + input.expiresInHours * 3_600_000).toISOString();
  await env.DB.prepare(
    `INSERT INTO admin_api_keys (id, token_hash, label, scope, created_at, expires_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  )
    .bind(id, tokenHash, input.label, input.scope, createdAt, expiresAt)
    .run();
  return {
    id,
    label: input.label,
    scope: input.scope,
    createdAt,
    expiresAt,
    lastUsedAt: null,
    revokedAt: null,
    token,
  };
}

export async function listApiKeys(env: Env): Promise<ApiKeySummary[]> {
  const { results } = await env.DB.prepare(
    `SELECT id, label, scope, created_at, expires_at, last_used_at, revoked_at
     FROM admin_api_keys ORDER BY created_at DESC, id`,
  ).all<ApiKeyRow>();
  return results.map(rowToSummary);
}

/** Soft-revoke a key (row kept for audit). Returns false when unknown/already revoked. */
export async function revokeApiKey(
  env: Env,
  id: string,
  now: () => number = Date.now,
): Promise<boolean> {
  const result = await env.DB.prepare(
    `UPDATE admin_api_keys SET revoked_at = ?
     WHERE id = ? AND revoked_at IS NULL`,
  )
    .bind(new Date(now()).toISOString(), id)
    .run();
  return (result.meta?.changes ?? 0) > 0;
}

export interface ValidatedApiKey {
  id: string;
  scope: ApiKeyScope;
}

/**
 * Validate a presented raw key by hash. Unexpired, unrevoked keys succeed
 * and stamp `last_used_at` (best-effort: a failed touch never fails auth).
 */
export async function validateApiKey(
  env: Env,
  token: string,
  now: () => number = Date.now,
): Promise<ValidatedApiKey | null> {
  const tokenHash = await sha256Hex(token);
  const row = await env.DB.prepare(
    `SELECT id, scope, expires_at, revoked_at FROM admin_api_keys WHERE token_hash = ?`,
  )
    .bind(tokenHash)
    .first<{ id: string; scope: string; expires_at: string; revoked_at: string | null }>();
  if (!row || row.revoked_at) return null;
  if (Date.parse(row.expires_at) <= now()) return null;
  const scope: ApiKeyScope = isApiKeyScope(row.scope) ? row.scope : "upload";
  await env.DB.prepare(`UPDATE admin_api_keys SET last_used_at = ? WHERE id = ?`)
    .bind(new Date(now()).toISOString(), row.id)
    .run()
    .catch(() => undefined);
  return { id: row.id, scope };
}
