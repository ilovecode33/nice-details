export interface Env {
  DB: D1Database;
  /** Built SPA assets (login page), served for all non-API paths. */
  ASSETS: Fetcher;
  /** Recovery/bootstrap token for the portal admin (wrangler secret). Unset = fail closed. */
  AUTH_ADMIN_TOKEN?: string;
  /**
   * Registered client apps (see registry.ts). May arrive as a JSON string
   * (.dev.vars), a parsed array (wrangler --var JSON injection), or — the
   * preferred deploy-time form — base64 in AUTH_APPS_JSON_B64.
   */
  AUTH_APPS_JSON?: string | Array<{ id: string; origin: string; secretEnv: string }>;
  AUTH_APPS_JSON_B64?: string;
  /** Per-app exchange secrets live in env vars named by each app's `secretEnv`. */
  [key: string]: unknown;
}

/** The single portal identity. All enrolled passkeys belong to this handle. */
export const ADMIN_HANDLE = "admin";
