import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "ilovecode33-blog-api",
    compatibilityDate: "2026-11-27",
    entrypoint: "src/index.ts",
    observability: {
      enabled: true,
    },
  },
});
