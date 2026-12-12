import type { AuthorizationServerBinding } from "@cloudflare/workers-oauth-provider";

export interface Env {
  /** Public variant objects (content-addressed WebP), served via /v1/*. */
  GALLERY_BUCKET: R2Bucket;
  /** Private originals archive (`blobs/<sourceHash>`). Optional: uploads still work without it. */
  ORIGINALS_BUCKET?: R2Bucket;
  /** Photo catalog — the single source of truth for the manifest. */
  DB: D1Database;
  ASSETS: Fetcher;
  /** Admin access token (cf secret). Unset means admin APIs fail closed. */
  ADMIN_TOKEN?: string;
  /** Optional public base URL (custom domain / r2.dev) for variant URLs; defaults to the Worker origin. */
  PUBLIC_BASE_URL?: string;
  /** Fallback gallery title when no title is stored in settings. */
  GALLERY_TITLE?: string;
  /** Shared secret authenticating this app to the gatekeeper exchange endpoint. */
  AUTH_GATEKEEPER_CLIENT_SECRET?: string;
  /** Service binding to the gatekeeper Worker (RPC code exchange). */
  AUTH_GATEKEEPER?: GatekeeperBinding;
  /** PostHog project key for server telemetry (cf secret; unset disables forwarding). */
  POSTHOG_KEY?: string;
  POSTHOG_HOST?: string;
  /** Deployment environment for telemetry tagging (production/preview). */
  APP_ENV?: string;
}

/** Props the gatekeeper AS stores in issued tokens (see apps/auth-gatekeeper/src/worker/oauth.ts). */
export interface OAuthAuthProps {
  userId: string;
}

/**
 * RPC surface of the auth-gatekeeper Worker (see apps/auth-gatekeeper):
 * one-time login-code exchange for browser sessions, and OAuth access
 * token validation for the `/mcp` resource (`AuthorizationServerBinding`
 * from `@cloudflare/workers-oauth-provider`).
 */
export interface GatekeeperBinding extends AuthorizationServerBinding<OAuthAuthProps> {
  exchangeCode(args: {
    appId: string;
    code: string;
    clientSecret: string;
  }): Promise<{ ok: boolean; userHandle?: string; returnTo?: string }>;
}

export type VariantName = "thumb" | "wall" | "full";

export interface VariantMeta {
  key: string;
  hash: string;
  width: number;
  height: number;
  bytes: number;
}

/** One catalog entry — same shape the manifest (and the r2 plugin) consumes. */
export interface PhotoEntry {
  id: string;
  sourceHash: string;
  title: string;
  description: string;
  tags: string[];
  takenAt: string | null;
  width: number;
  height: number;
  variants: Partial<Record<VariantName, VariantMeta>>;
}

export interface PhotoRow {
  id: string;
  source_hash: string;
  title: string;
  description: string;
  tags: string;
  taken_at: string | null;
  width: number;
  height: number;
  variants: string;
  original_key: string | null;
  created_at: string;
  deleted_at: string | null;
}
