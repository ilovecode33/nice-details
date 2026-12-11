export interface Env {
  DB: D1Database;
  /** Recovery/bootstrap token for the portal admin (wrangler secret). Unset = fail closed. */
  AUTH_ADMIN_TOKEN?: string;
  /** JSON array of registered client apps (see registry.ts). */
  AUTH_APPS_JSON?: string;
  /** Per-app exchange secrets live in env vars named by each app's `secretEnv`. */
  [key: string]: unknown;
}

/** The single portal identity. All enrolled passkeys belong to this handle. */
export const ADMIN_HANDLE = "admin";
