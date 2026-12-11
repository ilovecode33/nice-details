/// <reference types="vite/client" />

/** Baked in at build time from package.json (see vite.config.ts). */
declare const __APP_VERSION__: string;

interface ImportMetaEnv {
  /** Static-manifest mode: URL of gallery manifest JSON (see src/manifest.ts). */
  readonly VITE_GALLERY_MANIFEST_URL?: string;
  /** Auth gatekeeper portal base URL (passkey sign-in redirect target). */
  readonly VITE_AUTH_PORTAL_URL?: string;
  /** Telemetry environment override (production/staging/preview) */
  readonly PUBLIC_APP_ENV?: string;
  /** PR number for preview telemetry tagging */
  readonly PUBLIC_PR_NUMBER?: string;
  /** PostHog project key for telemetry transport (optional) */
  readonly PUBLIC_POSTHOG_KEY?: string;
  /** PostHog host override for telemetry transport (optional) */
  readonly PUBLIC_POSTHOG_HOST?: string;
}

declare module "@ilovecode33/image-gallery-r2/package.json" {
  const pkg: { readonly name: string; readonly version: string };
  export default pkg;
}

declare module "*.css";

declare module "*.module.css" {
  const classes: { readonly [key: string]: string };
  export default classes;
}
