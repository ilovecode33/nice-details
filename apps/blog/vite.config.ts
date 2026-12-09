import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { themeBootstrapScript } from "@ilovecode33/ui/theme";
import { resolveAppVersion } from "../../scripts/resolve-app-version.mjs";
import { htmlTagsPlugin } from "../../scripts/vite-plugins.mjs";

const appEnv = process.env.PUBLIC_APP_ENV;
const prNumber = process.env.PUBLIC_PR_NUMBER;
const blogApiUrl = process.env.PUBLIC_BLOG_API_URL;
const posthogKey = process.env.PUBLIC_POSTHOG_KEY;
const posthogHost = process.env.PUBLIC_POSTHOG_HOST;
const version = resolveAppVersion(new URL("./package.json", import.meta.url));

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
  define: {
    "import.meta.env.PUBLIC_APP_VERSION": JSON.stringify(version),
    ...(appEnv ? { "import.meta.env.PUBLIC_APP_ENV": JSON.stringify(appEnv) } : {}),
    ...(prNumber ? { "import.meta.env.PUBLIC_PR_NUMBER": JSON.stringify(prNumber) } : {}),
    ...(blogApiUrl ? { "import.meta.env.PUBLIC_BLOG_API_URL": JSON.stringify(blogApiUrl) } : {}),
    ...(posthogKey ? { "import.meta.env.PUBLIC_POSTHOG_KEY": JSON.stringify(posthogKey) } : {}),
    ...(posthogHost ? { "import.meta.env.PUBLIC_POSTHOG_HOST": JSON.stringify(posthogHost) } : {}),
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
