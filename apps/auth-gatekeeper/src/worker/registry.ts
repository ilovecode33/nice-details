import type { Env } from "./env";

/**
 * Registered client apps allowed to receive login handoffs. The portal only
 * ever redirects to an app's configured origin + its fixed callback path, and
 * code exchange requires that app's secret — an attacker cannot bounce a
 * victim (or a stolen code) to an arbitrary origin.
 */
export interface RegisteredApp {
  id: string;
  origin: string;
  /** Name of the env var holding this app's exchange secret. */
  secretEnv: string;
}

/**
 * Accepts the registry as a JSON string (.dev.vars / dashboard string var)
 * OR as an already-parsed array (`wrangler --var AUTH_APPS_JSON:[...]` is
 * parsed as JSON by wrangler and arrives as an array at runtime).
 */
export function parseApps(raw: unknown): RegisteredApp[] {
  let parsed: unknown = raw;
  // Unwrap up to two JSON layers: wrangler --var injection can arrive as an
  // array, a JSON string, or a quoted JSON string (\"[{...}]\").
  for (let i = 0; i < 3 && typeof parsed === "string"; i++) {
    if (!parsed) return [];
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(
    (entry): entry is RegisteredApp =>
      typeof entry === "object" &&
      entry !== null &&
      typeof (entry as RegisteredApp).id === "string" &&
      typeof (entry as RegisteredApp).origin === "string" &&
      typeof (entry as RegisteredApp).secretEnv === "string",
  );
}

/**
 * Resolve the registry from env. Preferred: `AUTH_APPS_JSON_B64` (base64) —
 * wrangler `--var` splits on the first colon and mangles raw JSON (colons in
 * keys/URLs), while base64 has no colon and survives every injection mode
 * (deploy `--var`, `.dev.vars`, dashboard). Falls back to plain
 * `AUTH_APPS_JSON` (string or array) for local `.dev.vars` convenience.
 */
export function parseAppsFromEnv(env: {
  AUTH_APPS_JSON?: unknown;
  AUTH_APPS_JSON_B64?: string;
}): RegisteredApp[] {
  if (env.AUTH_APPS_JSON_B64) {
    try {
      return parseApps(atob(env.AUTH_APPS_JSON_B64));
    } catch {
      return [];
    }
  }
  return parseApps(env.AUTH_APPS_JSON);
}

export function findApp(apps: RegisteredApp[], id: string | null): RegisteredApp | null {
  if (!id) return null;
  return apps.find((app) => app.id === id) ?? null;
}

export function appSecret(env: Env, app: RegisteredApp): string | undefined {
  const value = env[app.secretEnv];
  return typeof value === "string" && value ? value : undefined;
}

/**
 * Return targets must be same-origin relative paths. Anything else (absolute
 * URLs, protocol-relative, backslash tricks) collapses to the default.
 */
export function validateReturnTo(raw: unknown, fallback = "/"): string {
  if (typeof raw !== "string") return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return fallback;
  if (raw.length > 512) return fallback;
  return raw;
}

export function callbackUrl(app: RegisteredApp, code: string, returnTo: string): string {
  const url = new URL("/auth/callback", app.origin);
  url.searchParams.set("code", code);
  url.searchParams.set("return_to", returnTo);
  return url.toString();
}
