import { bindings, defineConfig, exports } from "cf/config";

/**
 * OKR realtime Worker (migrated from wrangler.jsonc via `cf migrate`).
 * Modes: production (default) and `preview` (a per-branch preview worker
 * `ilovecode33-okr-realtime-<slug>` deployed by
 * deploy-preview-okr-realtime.yml; its Durable Objects live in the preview
 * worker's own namespace, never production rooms). Slug comes from
 * PREVIEW_SLUG and defaults to the shared `preview` environment.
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
  const workerName = isPreview
    ? `ilovecode33-okr-realtime-${previewSlug()}`
    : "ilovecode33-okr-realtime";
  return {
    worker: {
      name: workerName,
      compatibilityDate: "2026-11-27",
      entrypoint: "src/index.ts",
      observability: {
        enabled: true,
      },
      env: {
        SYNC_ROOM: bindings.durableObject({
          worker: workerName,
          exportName: "SyncRoom",
        }),
      },
      exports: {
        SyncRoom: exports.durableObject({
          storage: "sqlite",
        }),
      },
    },
  };
});
