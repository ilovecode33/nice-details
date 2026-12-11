import { defineConfig } from "cf/config";

/**
 * Blog API Worker (migrated from wrangler.jsonc via `cf migrate`).
 * Modes: production (default) and `preview` (a per-branch preview worker
 * `ilovecode33-blog-api-<slug>` deployed by deploy-preview-blog-api.yml;
 * slug from PREVIEW_SLUG, defaulting to the shared `preview` environment).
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
  return {
    worker: {
      name: isPreview ? `ilovecode33-blog-api-${previewSlug()}` : "ilovecode33-blog-api",
      compatibilityDate: "2026-11-27",
      entrypoint: "src/index.ts",
      observability: {
        enabled: true,
      },
    },
  };
});
