import { defineConfig } from "cf/config";

/**
 * Blog API Worker (migrated from wrangler.jsonc via `cf migrate`).
 * Modes: production (default) and `preview` (the *-preview worker deployed
 * by deploy-preview-blog-api.yml for PRs and the preview integration branch).
 */
export default defineConfig(({ mode }) => {
  const isPreview = mode === "preview";
  return {
    worker: {
      name: isPreview ? "ilovecode33-blog-api-preview" : "ilovecode33-blog-api",
      compatibilityDate: "2026-11-27",
      entrypoint: "src/index.ts",
      observability: {
        enabled: true,
      },
    },
  };
});
