import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { themeBootstrapScript } from "@ilovecode33/ui/theme";
import { resolveAppVersion } from "../../scripts/resolve-app-version.mjs";
import { htmlTagsPlugin, markdownRawPlugin } from "../../scripts/vite-plugins.mjs";

const prNumber = process.env.PUBLIC_PR_NUMBER;
const version = resolveAppVersion(new URL("./package.json", import.meta.url));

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
  define: {
    "import.meta.env.PUBLIC_APP_VERSION": JSON.stringify(version),
    ...(prNumber ? { "import.meta.env.PUBLIC_PR_NUMBER": JSON.stringify(prNumber) } : {}),
  },
  build: {
    outDir: "dist",
    assetsDir: "static",
    emptyOutDir: true,
  },
  server: {
    port: 3100,
  },
  preview: {
    port: 3100,
  },
});
