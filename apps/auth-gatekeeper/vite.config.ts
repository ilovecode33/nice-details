import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { themeBootstrapScript } from "@ilovecode33/ui/theme";
import { htmlTagsPlugin } from "../../scripts/vite-plugins.mjs";

export default defineConfig({
  plugins: [
    react(),
    htmlTagsPlugin([
      {
        tag: "script",
        children: themeBootstrapScript(),
        injectTo: "head-prepend",
      },
    ]),
  ],
  build: {
    outDir: "dist",
    assetsDir: "static",
    emptyOutDir: true,
  },
  server: {
    port: 3204,
    // `wrangler dev` serves the portal API on 8788; proxy API calls there so
    // the Vite dev server exercises the real Worker backend.
    proxy: {
      "/api": "http://localhost:8788",
      "/healthz": "http://localhost:8788",
    },
  },
  preview: {
    port: 3204,
  },
});
