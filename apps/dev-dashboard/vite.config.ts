import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { themeBootstrapScript } from "@ilovecode33/ui/theme";
import { defineConfig } from "vite";
import { htmlTagsPlugin } from "../../scripts/vite-plugins.mjs";

const appEnv = process.env.PUBLIC_APP_ENV ?? "";
const prNumber = process.env.PUBLIC_PR_NUMBER ?? "";
const posthogKey = process.env.PUBLIC_POSTHOG_KEY ?? "";
const posthogHost = process.env.PUBLIC_POSTHOG_HOST ?? "";

export default defineConfig({
  define: {
    // Vite only exposes VITE_* vars via import.meta.env by default, so every
    // PUBLIC_* var the app reads must be mapped here explicitly (same pattern
    // as ui-landing/okr-web/cat-gallery).
    ...(appEnv ? { "import.meta.env.PUBLIC_APP_ENV": JSON.stringify(appEnv) } : {}),
    ...(prNumber ? { "import.meta.env.PUBLIC_PR_NUMBER": JSON.stringify(prNumber) } : {}),
    ...(posthogKey ? { "import.meta.env.PUBLIC_POSTHOG_KEY": JSON.stringify(posthogKey) } : {}),
    ...(posthogHost ? { "import.meta.env.PUBLIC_POSTHOG_HOST": JSON.stringify(posthogHost) } : {}),
  },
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
});
