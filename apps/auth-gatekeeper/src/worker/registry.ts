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

export function parseApps(json: string | undefined): RegisteredApp[] {
  if (!json) return [];
  try {
    const parsed: unknown = JSON.parse(json);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is RegisteredApp =>
        typeof entry === "object" &&
        entry !== null &&
        typeof (entry as RegisteredApp).id === "string" &&
        typeof (entry as RegisteredApp).origin === "string" &&
        typeof (entry as RegisteredApp).secretEnv === "string",
    );
  } catch {
    return [];
  }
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
