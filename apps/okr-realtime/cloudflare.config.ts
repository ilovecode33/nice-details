import { bindings, defineConfig, exports } from "cf/config";

/**
 * OKR realtime Worker (migrated from wrangler.jsonc via `cf migrate`).
 * Modes: production (default) and `preview` (the *-preview worker deployed
 * by deploy-preview-okr-realtime.yml; its Durable Objects live in the
 * preview worker's own namespace, never production rooms).
 */
export default defineConfig(({ mode }) => {
  const isPreview = mode === "preview";
  const workerName = isPreview ? "ilovecode33-okr-realtime-preview" : "ilovecode33-okr-realtime";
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
