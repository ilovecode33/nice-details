import { bindings, defineConfig } from "cf/config";

/**
 * Dev Dashboard Worker: one page that indexes what is running where —
 * production environments, live per-branch previews (Workers and Pages),
 * open PRs with check status, Cloudflare resource inventory, and links to
 * the repo knowledge base. Data is aggregated server-side per request
 * (GitHub public API + Cloudflare API when a token is configured as a
 * Worker secret); the browser never sees any credential.
 *
 * Modes: production (default) serves dev-dashboard.ilovecode33.fyi;
 * `--mode preview` deploys a per-branch worker `dev-dashboard-<slug>`
 * (slug from PREVIEW_SLUG, defaulting to the shared `preview` slug),
 * mirroring the cat-gallery/okr-realtime preview naming.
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
      name: isPreview ? `dev-dashboard-${slug}` : "dev-dashboard",
      compatibilityDate: "2026-12-01",
      entrypoint: "worker/index.ts",
      assets: {
        notFoundHandling: "single-page-application",
        // Required so /api/* and /healthz reach the Worker instead of the
        // SPA fallback.
        runWorkerFirst: true,
      },
      observability: {
        enabled: true,
      },
      domains: isPreview ? [] : ["dev-dashboard.ilovecode33.fyi"],
      env: {
        ASSETS: bindings.assets(),
      },
    },
  };
});
