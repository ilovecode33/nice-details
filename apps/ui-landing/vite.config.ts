import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { themeBootstrapScript } from "@ilovecode33/ui/theme";
import { htmlTagsPlugin, markdownRawPlugin } from "../../scripts/vite-plugins.mjs";

export default defineConfig({
  plugins: [
    react(),
    markdownRawPlugin(),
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
    port: 3200,
  },
  preview: {
    port: 3200,
  },
});
