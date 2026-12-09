import type { TelemetryEnvironment } from "./types";

const LOCAL_ENV_ALIASES = new Set(["local", "dev", "development"]);
const STAGING_ENV_ALIASES = new Set(["staging", "preview", "test", "qa"]);
const PRODUCTION_ENV_ALIASES = new Set(["production", "prod"]);

const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "0.0.0.0"]);

export interface ResolveTelemetryEnvironmentOptions {
  /** Explicit environment string (e.g. `PUBLIC_APP_ENV`). */
  env?: string;
  /** Whether the bundler is running in development mode (e.g. `import.meta.env.DEV`). */
  isDev?: boolean;
  /** Pull request number when built for a preview deployment (e.g. `PUBLIC_PR_NUMBER`). */
  prNumber?: string;
  /** Optional hostname override; defaults to `location.hostname` in browsers. */
  hostname?: string;
}

/**
 * Normalizes raw environment names into `"local"`, `"staging"`, or `"production"`.
 * Returns `undefined` when `value` is empty or unrecognized.
 */
export function normalizeTelemetryEnvironment(
  value: string | undefined,
): TelemetryEnvironment | undefined {
  const normalized = value?.trim().toLowerCase();
  if (!normalized) return undefined;
  if (LOCAL_ENV_ALIASES.has(normalized)) return "local";
  if (STAGING_ENV_ALIASES.has(normalized)) return "staging";
  if (PRODUCTION_ENV_ALIASES.has(normalized)) return "production";
  return undefined;
}

/** Returns `true` if the environment represents a local developer machine. */
export function isLocalEnvironment(env: string | undefined): boolean {
  return normalizeTelemetryEnvironment(env) === "local";
}

/** Returns `true` if a hostname points to a local development server. */
export function isLocalHostname(hostname: string | undefined): boolean {
  const normalized = hostname?.trim().toLowerCase();
  if (!normalized) return false;
  return LOCAL_HOSTNAMES.has(normalized) || normalized.endsWith(".local");
}

/**
 * Resolves the canonical telemetry environment (`"local"` | `"staging"` | `"production"`).
 *
 * Precedence:
 * 1. Explicit `env` (e.g. `PUBLIC_APP_ENV`)
 * 2. `isDev === true` → `"local"`
 * 3. Non-empty `prNumber` → `"staging"`
 * 4. Local browser hostname (`localhost`, `127.0.0.1`, `*.local`) → `"local"`
 * 5. Fallback → `"production"`
 */
export function resolveTelemetryEnvironment(
  options: ResolveTelemetryEnvironmentOptions = {},
): TelemetryEnvironment {
  const explicit = normalizeTelemetryEnvironment(options.env);
  if (explicit) return explicit;
  if (options.isDev) return "local";
  if (options.prNumber?.trim()) return "staging";

  const hostname =
    options.hostname ?? (typeof location !== "undefined" ? location.hostname : undefined);
  if (isLocalHostname(hostname)) return "local";

  return "production";
}
