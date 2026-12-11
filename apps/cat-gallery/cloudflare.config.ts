import { bindings, defineConfig } from "cf/config";

/**
 * Cat gallery Worker (migrated from wrangler.toml via `cf migrate`).
 *
 * One config, two modes: production (default) serves cat.ilovecode33.fyi
 * against the production D1/R2 buckets and binds the production gatekeeper;
 * `--mode preview` serves a per-branch preview worker
 * (`cat-gallery-<slug>`, slug from PREVIEW_SLUG, defaulting to the shared
 * `preview` integration environment) against that branch's own preview
 * D1/R2 buckets and binds the same slug's gatekeeper. Preview deployments
 * for different branches are fully isolated and are deleted by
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
      name: isPreview ? `cat-gallery-${slug}` : "cat-gallery",
      compatibilityDate: "2026-12-01",
      entrypoint: "worker/index.ts",
      assets: {
        notFoundHandling: "single-page-application",
        // Required: without it Cloudflare serves the SPA fallback for
        // browser navigations without invoking the Worker, so the
        // /auth/callback login redirect never runs.
        runWorkerFirst: true,
      },
      domains: isPreview ? [] : ["cat.ilovecode33.fyi"],
      env: {
        DB: bindings.d1({
          name: isPreview ? `cat-gallery-${slug}` : "cat-gallery",
          // Only the shared preview environment has a pre-provisioned id;
          // per-branch preview databases are provisioned by name on deploy.
          ...(isPreview && slug === "preview"
            ? { id: "53405018-7e0a-42ca-8e4f-9d3837d1ee47" }
            : isPreview
              ? {}
              : { id: "99c4f5c9-9660-4b1f-9465-68cf8f4bd056" }),
        }),
        GALLERY_BUCKET: bindings.r2({
          name: isPreview ? `cat-gallery-${slug}` : "cat-gallery",
        }),
        ORIGINALS_BUCKET: bindings.r2({
          name: isPreview ? `cat-gallery-originals-${slug}` : "cat-gallery-originals",
        }),
        AUTH_GATEKEEPER: bindings.worker({
          worker: isPreview ? `auth-gatekeeper-${slug}` : "auth-gatekeeper",
        }),
        ASSETS: bindings.assets(),
        PUBLIC_BASE_URL: bindings.text(""),
        ADMIN_TOKEN: bindings.secret(),
        AUTH_GATEKEEPER_CLIENT_SECRET: bindings.secret(),
      },
    },
  };
});
