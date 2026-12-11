import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { themeBootstrapScript } from "@ilovecode33/ui/theme";
import { htmlTagsPlugin } from "../../scripts/vite-plugins.mjs";

export default defineConfig({
  plugins: [
    cloudflare(),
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
    // No /api proxy: the Cloudflare Vite plugin runs the Worker itself
    // (via cloudflare.config.ts) inside the Vite dev server.
  },
  preview: {
    port: 3204,
  },
});
