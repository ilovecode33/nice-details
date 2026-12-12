export interface Env {
  DB: D1Database;
  /** Built SPA assets (login page), served for all non-API paths. */
  ASSETS: Fetcher;
  /** OAuth authorization-server state (clients, grants, codes, tokens) — hashed at rest by the provider library. */
  OAUTH_KV: KVNamespace;
  /**
   * HMAC secret (≥32 chars) for remembered OAuth consent approvals.
   * Unset = approvals are asked every time (fail-safe default).
   */
  CONSENT_SECRET?: string;
  /** Recovery/bootstrap token for the portal admin (cf secret). Unset = fail closed. */
  AUTH_ADMIN_TOKEN?: string;
  /**
   * Registered client apps (see registry.ts), declared literally in each
   * environment's wrangler config [vars]. May arrive as a JSON string or a
   * parsed array depending on the injection source.
   */
  AUTH_APPS_JSON?: string | Array<{ id: string; origin: string; secretEnv: string }>;
  /** Per-app exchange secrets live in env vars named by each app's `secretEnv`. */
  [key: string]: unknown;
}

/** The single portal identity. All enrolled passkeys belong to this handle. */
export const ADMIN_HANDLE = "admin";
