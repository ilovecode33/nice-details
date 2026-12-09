import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { themeBootstrapScript } from "@ilovecode33/ui/theme";
import { htmlTagsPlugin, markdownRawPlugin } from "../../scripts/vite-plugins.mjs";

const appEnv = process.env.PUBLIC_APP_ENV ?? "";
const prNumber = process.env.PUBLIC_PR_NUMBER ?? "";
const posthogKey = process.env.PUBLIC_POSTHOG_KEY ?? "";
const posthogHost = process.env.PUBLIC_POSTHOG_HOST ?? "";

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
    ...(appEnv ? { "import.meta.env.PUBLIC_APP_ENV": JSON.stringify(appEnv) } : {}),
    ...(prNumber ? { "import.meta.env.PUBLIC_PR_NUMBER": JSON.stringify(prNumber) } : {}),
    ...(posthogKey ? { "import.meta.env.PUBLIC_POSTHOG_KEY": JSON.stringify(posthogKey) } : {}),
    ...(posthogHost ? { "import.meta.env.PUBLIC_POSTHOG_HOST": JSON.stringify(posthogHost) } : {}),
  },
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
