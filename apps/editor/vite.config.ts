import { themeBootstrapScript } from "@ilovecode33/ui/theme";
import { defineConfig } from "vite";
import { htmlTagsPlugin } from "../../scripts/vite-plugins.mjs";

export default defineConfig({
  plugins: [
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
    port: 3000,
  },
  preview: {
    port: 3000,
  },
});
