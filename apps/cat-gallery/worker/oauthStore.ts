import { randomToken, sha256Hex, timingSafeEqual, toBase64Url } from "@ilovecode33/auth-passkey";
import { isApiKeyScope, type ApiKeyScope } from "./apiKeys";
import type { Env } from "./types";

/**
 * OAuth store (D1 tables from migration 0004): dynamically registered
 * clients, consent grants, single-use authorization codes, and rotating
 * access/refresh token pairs. Only SHA-256 hashes of codes, tokens, and
 * client secrets are stored — a database leak yields no usable values.
 *
 * Lifetimes: authorization codes 10 minutes; access tokens 1 hour;
 * refresh tokens 1 year with rotation on every use (presenting an
 * already-rotated refresh token revokes the whole grant — reuse
 * detection). Revoking a grant in /admin kills every token under it.
 * Scopes reuse the API-key scope names (`upload` ⊂ `manage`).
 */

export const OAUTH_SCOPES: readonly ApiKeyScope[] = ["upload", "manage"];
export const OAUTH_ACCESS_TTL_SEC = 3600;
export const OAUTH_REFRESH_TTL_SEC = 365 * 24 * 3600;
export const OAUTH_CODE_TTL_MS = 10 * 60 * 1000;

export interface OAuthClient {
  clientId: string;
  clientName: string;
  redirectUris: string[];
  scope: string | null;
  hasSecret: boolean;
  createdAt: string;
}

interface ClientRow {
  client_id: string;
  client_secret_hash: string | null;
  client_name: string;
  redirect_uris: string;
  scope: string | null;
  created_at: string;
}

export interface OAuthGrant {
  id: string;
  clientId: string;
  clientName: string;
  scope: ApiKeyScope;
  createdAt: string;
  revokedAt: string | null;
  /** Latest token pair expiries for the management list; null when never exchanged. */
  accessExpiresAt: string | null;
  refreshExpiresAt: string | null;
}

interface GrantRow {
  id: string;
  client_id: string;
  client_name: string;
  scope: string;
  created_at: string;
  revoked_at: string | null;
  access_expires_at: string | null;
  refresh_expires_at: string | null;
}

/**
 * Normalize a requested scope string to the strongest granted scope.
 * Empty/absent → "upload". Returns null for any unknown scope token.
 */
export function normalizeOAuthScope(raw: string | null | undefined): ApiKeyScope | null {
  if (!raw || !raw.trim()) return "upload";
  const parts = raw.trim().split(/\s+/);
  if (parts.some((p) => !isApiKeyScope(p))) return null;
  return parts.includes("manage") ? "manage" : "upload";
}

function parseRedirectUris(text: string): string[] {
  try {
    const parsed: unknown = JSON.parse(text);
    return Array.isArray(parsed) ? parsed.filter((u): u is string => typeof u === "string") : [];
  } catch {
    return [];
  }
}

function rowToClient(row: ClientRow): OAuthClient {
  return {
    clientId: row.client_id,
    clientName: row.client_name,
    redirectUris: parseRedirectUris(row.redirect_uris),
    scope: row.scope,
    hasSecret: row.client_secret_hash !== null,
    createdAt: row.created_at,
  };
}

/** Register a public (no-secret, PKCE) or confidential (secret issued) client. */
export async function createOAuthClient(
  env: Env,
  input: {
    clientName: string;
    redirectUris: string[];
    scope: string | null;
    confidential: boolean;
  },
  now: () => number = Date.now,
): Promise<{ client: OAuthClient; clientSecret: string | null }> {
  const clientId = randomToken(18);
  const clientSecret = input.confidential ? randomToken(32) : null;
  const secretHash = clientSecret ? await sha256Hex(clientSecret) : null;
  const createdAt = new Date(now()).toISOString();
  await env.DB.prepare(
    `INSERT INTO oauth_clients (client_id, client_secret_hash, client_name, redirect_uris, scope, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      clientId,
      secretHash,
      input.clientName,
      JSON.stringify(input.redirectUris),
      input.scope,
      createdAt,
    )
    .run();
  return {
    client: {
      clientId,
      clientName: input.clientName,
      redirectUris: input.redirectUris,
      scope: input.scope,
      hasSecret: clientSecret !== null,
      createdAt,
    },
    clientSecret,
  };
}

export async function getOAuthClient(env: Env, clientId: string): Promise<OAuthClient | null> {
  const row = await env.DB.prepare(
    `SELECT client_id, client_secret_hash, client_name, redirect_uris, scope, created_at
     FROM oauth_clients WHERE client_id = ?`,
  )
    .bind(clientId)
    .first<ClientRow>();
  return row ? rowToClient(row) : null;
}

/** Constant-time check of a presented client secret against its stored hash. */
export async function verifyClientSecret(
  env: Env,
  clientId: string,
  presented: string | null,
): Promise<boolean> {
  const row = await env.DB.prepare(
    `SELECT client_secret_hash FROM oauth_clients WHERE client_id = ?`,
  )
    .bind(clientId)
    .first<{ client_secret_hash: string | null }>();
  if (!row || !row.client_secret_hash) return false;
  return timingSafeEqual(await sha256Hex(presented ?? ""), row.client_secret_hash);
}

export async function createOAuthGrant(
  env: Env,
  input: { clientId: string; scope: ApiKeyScope },
  now: () => number = Date.now,
): Promise<string> {
  const id = randomToken(18);
  await env.DB.prepare(
    `INSERT INTO oauth_grants (id, client_id, scope, created_at) VALUES (?, ?, ?, ?)`,
  )
    .bind(id, input.clientId, input.scope, new Date(now()).toISOString())
    .run();
  return id;
}

export async function createOAuthCode(
  env: Env,
  input: {
    grantId: string;
    clientId: string;
    redirectUri: string;
    scope: ApiKeyScope;
    codeChallenge: string;
  },
  now: () => number = Date.now,
): Promise<string> {
  const code = randomToken(32);
  await env.DB.prepare(
    `INSERT INTO oauth_codes (code_hash, grant_id, client_id, redirect_uri, scope, code_challenge, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      await sha256Hex(code),
      input.grantId,
      input.clientId,
      input.redirectUri,
      input.scope,
      input.codeChallenge,
      new Date(now() + OAUTH_CODE_TTL_MS).toISOString(),
    )
    .run();
  return code;
}

interface CodeRow {
  grant_id: string;
  client_id: string;
  redirect_uri: string;
  scope: string;
  code_challenge: string;
  expires_at: string;
  used_at: string | null;
}

/** PKCE S256 verification: base64url(SHA-256(verifier)) equals the stored challenge. */
export async function verifyPkceS256(verifier: string, challenge: string): Promise<boolean> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return timingSafeEqual(toBase64Url(new Uint8Array(digest)), challenge);
}

export interface ConsumedCode {
  grantId: string;
  scope: ApiKeyScope;
}

/**
 * Spend an authorization code exactly once. Validates client, redirect
 * URI, expiry, unused state, and the PKCE verifier; the code is burned
 * (marked used) before tokens are issued so a replay always fails.
 */
export async function consumeOAuthCode(
  env: Env,
  input: { code: string; clientId: string; redirectUri: string; codeVerifier: string },
  now: () => number = Date.now,
): Promise<ConsumedCode | { error: string }> {
  const row = await env.DB.prepare(
    `SELECT grant_id, client_id, redirect_uri, scope, code_challenge, expires_at, used_at
     FROM oauth_codes WHERE code_hash = ?`,
  )
    .bind(await sha256Hex(input.code))
    .first<CodeRow>();
  if (!row) return { error: "invalid code" };
  if (row.used_at) return { error: "code already used" };
  if (Date.parse(row.expires_at) <= now()) return { error: "code expired" };
  if (row.client_id !== input.clientId) return { error: "client mismatch" };
  if (row.redirect_uri !== input.redirectUri) return { error: "redirect_uri mismatch" };
  if (!(await verifyPkceS256(input.codeVerifier, row.code_challenge))) {
    return { error: "pkce verification failed" };
  }
  const burned = await env.DB.prepare(
    `UPDATE oauth_codes SET used_at = ? WHERE code_hash = ? AND used_at IS NULL`,
  )
    .bind(new Date(now()).toISOString(), await sha256Hex(input.code))
    .run();
  if ((burned.meta?.changes ?? 0) === 0) return { error: "code already used" };
  const grant = await getGrantRow(env, row.grant_id);
  if (!grant || grant.revoked_at) return { error: "grant revoked" };
  return { grantId: row.grant_id, scope: isApiKeyScope(row.scope) ? row.scope : "upload" };
}

async function getGrantRow(
  env: Env,
  grantId: string,
): Promise<{ client_id: string; scope: string; revoked_at: string | null } | null> {
  return env.DB.prepare(`SELECT client_id, scope, revoked_at FROM oauth_grants WHERE id = ?`)
    .bind(grantId)
    .first();
}

export interface IssuedTokens {
  accessToken: string;
  refreshToken: string;
  accessExpiresAt: string;
  refreshExpiresAt: string;
  scope: ApiKeyScope;
  expiresIn: number;
}

/** Mint a fresh access+refresh pair under a grant (initial issue or rotation). */
export async function issueOAuthTokens(
  env: Env,
  grant: { grantId: string; clientId: string; scope: ApiKeyScope },
  now: () => number = Date.now,
): Promise<IssuedTokens> {
  const accessToken = randomToken(32);
  const refreshToken = randomToken(32);
  const accessExpiresAt = new Date(now() + OAUTH_ACCESS_TTL_SEC * 1000).toISOString();
  const refreshExpiresAt = new Date(now() + OAUTH_REFRESH_TTL_SEC * 1000).toISOString();
  await env.DB.prepare(
    `INSERT INTO oauth_tokens
       (id, grant_id, client_id, scope, access_token_hash, refresh_token_hash, access_expires_at, refresh_expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      randomToken(18),
      grant.grantId,
      grant.clientId,
      grant.scope,
      await sha256Hex(accessToken),
      await sha256Hex(refreshToken),
      accessExpiresAt,
      refreshExpiresAt,
      new Date(now()).toISOString(),
    )
    .run();
  return {
    accessToken,
    refreshToken,
    accessExpiresAt,
    refreshExpiresAt,
    scope: grant.scope,
    expiresIn: OAUTH_ACCESS_TTL_SEC,
  };
}

export interface ValidatedAccessToken {
  grantId: string;
  clientId: string;
  scope: ApiKeyScope;
}

/** Validate a presented access token; stamps last_used_at on success. */
export async function validateOAuthAccessToken(
  env: Env,
  token: string,
  now: () => number = Date.now,
): Promise<ValidatedAccessToken | null> {
  const row = await env.DB.prepare(
    `SELECT t.id, t.grant_id, t.client_id, t.scope, t.access_expires_at, t.revoked_at, g.revoked_at AS grant_revoked_at
     FROM oauth_tokens t JOIN oauth_grants g ON g.id = t.grant_id
     WHERE t.access_token_hash = ?`,
  )
    .bind(await sha256Hex(token))
    .first<{
      id: string;
      grant_id: string;
      client_id: string;
      scope: string;
      access_expires_at: string;
      revoked_at: string | null;
      grant_revoked_at: string | null;
    }>();
  if (!row || row.revoked_at || row.grant_revoked_at) return null;
  if (Date.parse(row.access_expires_at) <= now()) return null;
  await env.DB.prepare(`UPDATE oauth_tokens SET last_used_at = ? WHERE id = ?`)
    .bind(new Date(now()).toISOString(), row.id)
    .run()
    .catch(() => undefined);
  return {
    grantId: row.grant_id,
    clientId: row.client_id,
    scope: isApiKeyScope(row.scope) ? row.scope : "upload",
  };
}

/**
 * Rotate a refresh token: the presented pair is revoked and a fresh pair
 * issued under the same grant. Presenting an already-revoked refresh
 * token is treated as reuse/theft — the whole grant is revoked.
 */
export async function rotateOAuthRefreshToken(
  env: Env,
  input: { refreshToken: string; clientId: string },
  now: () => number = Date.now,
): Promise<IssuedTokens | { error: string }> {
  const row = await env.DB.prepare(
    `SELECT id, grant_id, client_id, scope, refresh_expires_at, revoked_at
     FROM oauth_tokens WHERE refresh_token_hash = ?`,
  )
    .bind(await sha256Hex(input.refreshToken))
    .first<{
      id: string;
      grant_id: string;
      client_id: string;
      scope: string;
      refresh_expires_at: string;
      revoked_at: string | null;
    }>();
  if (!row) return { error: "unknown refresh token" };
  if (row.client_id !== input.clientId) return { error: "client mismatch" };
  if (row.revoked_at) {
    await revokeOAuthGrant(env, row.grant_id, now).catch(() => undefined);
    return { error: "refresh token reuse detected; grant revoked" };
  }
  if (Date.parse(row.refresh_expires_at) <= now()) return { error: "refresh token expired" };
  const grant = await getGrantRow(env, row.grant_id);
  if (!grant || grant.revoked_at) return { error: "grant revoked" };
  await env.DB.prepare(`UPDATE oauth_tokens SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL`)
    .bind(new Date(now()).toISOString(), row.id)
    .run();
  return issueOAuthTokens(
    env,
    {
      grantId: row.grant_id,
      clientId: row.client_id,
      scope: isApiKeyScope(row.scope) ? row.scope : "upload",
    },
    now,
  );
}

/** Revoke one token pair by raw access or refresh value (RFC 7009). Returns true when a row matched. */
export async function revokeOAuthToken(env: Env, token: string): Promise<boolean> {
  const hash = await sha256Hex(token);
  const revokedAt = new Date().toISOString();
  const byAccess = await env.DB.prepare(
    `UPDATE oauth_tokens SET revoked_at = ? WHERE access_token_hash = ? AND revoked_at IS NULL`,
  )
    .bind(revokedAt, hash)
    .run();
  if ((byAccess.meta?.changes ?? 0) > 0) return true;
  const byRefresh = await env.DB.prepare(
    `UPDATE oauth_tokens SET revoked_at = ? WHERE refresh_token_hash = ? AND revoked_at IS NULL`,
  )
    .bind(revokedAt, hash)
    .run();
  return (byRefresh.meta?.changes ?? 0) > 0;
}

/** Revoke a grant and every token pair under it. Returns false when unknown/already revoked. */
export async function revokeOAuthGrant(
  env: Env,
  grantId: string,
  now: () => number = Date.now,
): Promise<boolean> {
  const revokedAt = new Date(now()).toISOString();
  const result = await env.DB.prepare(
    `UPDATE oauth_grants SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL`,
  )
    .bind(revokedAt, grantId)
    .run();
  const changed = (result.meta?.changes ?? 0) > 0;
  await env.DB.prepare(
    `UPDATE oauth_tokens SET revoked_at = ? WHERE grant_id = ? AND revoked_at IS NULL`,
  )
    .bind(revokedAt, grantId)
    .run();
  return changed;
}

/** Management list: every grant with its client name and latest token expiries. */
export async function listOAuthGrants(env: Env): Promise<OAuthGrant[]> {
  const { results } = await env.DB.prepare(
    `SELECT g.id, g.client_id, c.client_name, g.scope, g.created_at, g.revoked_at,
            t.access_expires_at, t.refresh_expires_at
     FROM oauth_grants g
     JOIN oauth_clients c ON c.client_id = g.client_id
     LEFT JOIN oauth_tokens t ON t.id = (
       SELECT id FROM oauth_tokens WHERE grant_id = g.id ORDER BY created_at DESC LIMIT 1
     )
     ORDER BY g.created_at DESC, g.id`,
  ).all<GrantRow>();
  return results.map((row) => ({
    id: row.id,
    clientId: row.client_id,
    clientName: row.client_name,
    scope: isApiKeyScope(row.scope) ? row.scope : "upload",
    createdAt: row.created_at,
    revokedAt: row.revoked_at,
    accessExpiresAt: row.access_expires_at,
    refreshExpiresAt: row.refresh_expires_at,
  }));
}
