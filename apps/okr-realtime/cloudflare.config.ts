import { bindings, defineConfig, exports } from "cf/config";

export default defineConfig({
  worker: {
    name: "ilovecode33-okr-realtime",
    compatibilityDate: "2026-11-27",
    entrypoint: "src/index.ts",
    observability: {
      enabled: true,
    },
    env: {
      SYNC_ROOM: bindings.durableObject({
        /**
         * cf migrate: `SYNC_ROOM` binds to `SyncRoom`, which this Worker exports. Use `exports.SyncRoom` from `cloudflare:workers` (or `ctx.exports.SyncRoom`) instead: it's typed, and in a Preview it stays inside the Preview. Then remove `SYNC_ROOM` from `worker.env`.
         * @see https://developers.cloudflare.com/workers/runtime-apis/context/#exports
         */
        worker: "ilovecode33-okr-realtime",
        exportName: "SyncRoom",
      }),
    },
    exports: {
      SyncRoom: exports.durableObject({
        storage: "sqlite",
      }),
    },
  },
});
