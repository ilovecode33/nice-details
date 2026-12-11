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
 * Per-environment wrangler configs carry the registry as a literal
 * AUTH_APPS_JSON string in [vars]; .dev.vars may also supply it unquoted
 * (arrives parsed). Both shapes — and a doubly-encoded JSON string — are
 * accepted here.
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
