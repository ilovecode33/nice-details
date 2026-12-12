import { bindings, defineConfig } from "cf/config";

/**
 * Auth gatekeeper portal (migrated from wrangler.toml via `cf migrate`).
 *
 * One config, two modes: production (default) serves auth.ilovecode33.fyi
 * against the production D1; `--mode preview` serves a per-branch preview
 * worker (`auth-gatekeeper-<slug>`, slug from PREVIEW_SLUG, defaulting to
 * the shared `preview` integration environment) against that branch's own
 * preview D1. Preview deployments for different branches are fully
 * isolated (own worker, database, and passkey RP ID) and are deleted by
 * cleanup-preview.yml when their PR/branch goes away. D1 schema migrations
 * are applied with `cf d1 migrations apply <database-id> --dir migrations`
 * (cf does not carry migrations_dir in config).
 */
function previewSlug(): string {
  const raw = (process.env.PREVIEW_SLUG ?? "preview").toLowerCase();
  const slug = raw
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return slug || "preview";
}

export default defineConfig(({ mode }) => {
  const isPreview = mode === "preview";
  const slug = previewSlug();
  return {
    worker: {
      name: isPreview ? `auth-gatekeeper-${slug}` : "auth-gatekeeper",
      compatibilityDate: "2026-12-01",
      // Required by @cloudflare/workers-oauth-provider for Client ID
      // Metadata Documents (SSRF-safe outbound metadata fetches).
      compatibilityFlags: ["global_fetch_strictly_public"],
      entrypoint: "src/worker/index.ts",
      assets: {
        notFoundHandling: "single-page-application",
        // Required: without it Cloudflare serves the SPA fallback for
        // browser navigations without invoking the Worker, so the OAuth
        // /authorize route (consent page) would never run in a browser.
        // The Worker delegates SPA serving to ASSETS.fetch itself.
        runWorkerFirst: true,
      },
      domains: isPreview ? [] : ["auth.ilovecode33.fyi"],
      env: {
        AUTH_APPS_JSON: bindings.text(
          JSON.stringify([
            {
              id: "cat-gallery",
              origin: isPreview
                ? (process.env.CAT_PREVIEW_ORIGIN ??
                  `https://cat-gallery-${slug}.2y6ddt55g7.workers.dev`)
                : "https://cat.ilovecode33.fyi",
              secretEnv: "APP_SECRET_CAT_GALLERY",
            },
          ]),
        ),
        DB: bindings.d1({
          name: isPreview ? `auth-gatekeeper-${slug}` : "auth-gatekeeper",
          // Only the shared preview environment has a pre-provisioned id;
          // per-branch preview databases are provisioned by name on deploy.
          ...(isPreview && slug === "preview"
            ? { id: "8bc8be27-3496-41ca-b161-8063d1a40004" }
            : isPreview
              ? {}
              : { id: "d5a595bc-03cb-488e-8249-07428855b133" }),
        }),
        ASSETS: bindings.assets(),
        // OAuth AS state. Namespace ids are pinned (pre-created via API)
        // because the CI deploy token has no KV-namespace provisioning
        // permission — cf deploy's auto-provision fails with 401. Preview
        // slugs share one namespace (preview-only data; per-slug isolation
        // needs the deploy token granted KV edit, then ids can go per-slug).
        OAUTH_KV: bindings.kv({
          id: isPreview
            ? "36d1341738ed4208ae38aa1a77bd336c" // auth-gatekeeper-oauth-preview
            : "f3c3c90129cb44648a30d876f33039a4", // auth-gatekeeper-oauth
        }),
        AUTH_ADMIN_TOKEN: bindings.secret(),
        APP_SECRET_CAT_GALLERY: bindings.secret(),
        CONSENT_SECRET: bindings.secret(),
      },
    },
  };
});
