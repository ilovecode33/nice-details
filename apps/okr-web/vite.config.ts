import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { SURFACES } from "@ilovecode33/ui-tokens";
import { themeBootstrapScript } from "@ilovecode33/ui/theme";
import { resolveAppVersion } from "../../scripts/resolve-app-version.mjs";
import { copyFilesPlugin, htmlTagsPlugin } from "../../scripts/vite-plugins.mjs";

const require = createRequire(import.meta.url);
// The shared worker ships with the app-updates package; serve it at the root.
const serviceWorker = require.resolve("@ilovecode33/app-updates/sw.js");
const syncUrl = process.env.PUBLIC_SYNC_URL;
const buildTime = new Date().toISOString();
const version = resolveAppVersion(new URL("./package.json", import.meta.url));

function readGit(args: string[]): string {
  try {
    return execFileSync("git", args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

const prNumber = process.env.PUBLIC_PR_NUMBER ?? "";
const appEnv = process.env.PUBLIC_APP_ENV ?? "";
const posthogKey = process.env.PUBLIC_POSTHOG_KEY ?? "";
const posthogHost = process.env.PUBLIC_POSTHOG_HOST ?? "";
const buildBranch =
  process.env.PUBLIC_BUILD_BRANCH ||
  process.env.GITHUB_HEAD_REF ||
  readGit(["rev-parse", "--abbrev-ref", "HEAD"]);
const buildCommit = (
  process.env.PUBLIC_BUILD_COMMIT ||
  process.env.GITHUB_SHA ||
  readGit(["rev-parse", "--short=7", "HEAD"])
).slice(0, 7);

function resolveChunkName(id: string): string | undefined {
  if (/node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return "lib-react";
  if (/node_modules[\\/]zod[\\/]/.test(id)) return "lib-zod";
  if (/node_modules[\\/]lucide-react[\\/]/.test(id)) return "lib-icons";
  if (
    /(packages[\\/](ui|ui-core|ui-tokens|state-machine)|node_modules[\\/]@ilovecode33[\\/](ui|ui-core|ui-tokens|state-machine))[\\/]dist[\\/]/.test(
      id,
    )
  ) {
    return "lib-ui";
  }
  if (
    /(packages[\\/](okr-shared|persistence|query|app-updates|browser-export|logger|telemetry)|node_modules[\\/]@ilovecode33[\\/](okr-shared|persistence|query|app-updates|browser-export|logger|telemetry))[\\/]dist[\\/]/.test(
      id,
    )
  ) {
    return "lib-domain";
  }
  return undefined;
}

export default defineConfig({
  plugins: [
    react(),
    htmlTagsPlugin([
      {
        tag: "meta",
        attrs: { name: "app-version", content: version },
        injectTo: "head",
      },
      {
        tag: "meta",
        attrs: { name: "app-build", content: buildTime },
        injectTo: "head",
      },
      {
        tag: "meta",
        attrs: { name: "theme-color", content: SURFACES.light.bg },
        injectTo: "head",
      },
      {
        tag: "meta",
        attrs: {
          name: "apple-mobile-web-app-status-bar-style",
          content: "default",
        },
        injectTo: "head",
      },
      {
        tag: "script",
        children: themeBootstrapScript(),
        injectTo: "head-prepend",
      },
    ]),
    copyFilesPlugin([{ from: serviceWorker, to: "sw.js" }]),
  ],
  define: {
    "import.meta.env.PUBLIC_APP_VERSION": JSON.stringify(version),
    "import.meta.env.PUBLIC_BUILD_TIME": JSON.stringify(buildTime),
    "import.meta.env.PUBLIC_BUILD_BRANCH": JSON.stringify(buildBranch),
    "import.meta.env.PUBLIC_BUILD_COMMIT": JSON.stringify(buildCommit),
    "import.meta.env.PUBLIC_PR_NUMBER": JSON.stringify(prNumber),
    ...(appEnv ? { "import.meta.env.PUBLIC_APP_ENV": JSON.stringify(appEnv) } : {}),
    ...(posthogKey ? { "import.meta.env.PUBLIC_POSTHOG_KEY": JSON.stringify(posthogKey) } : {}),
    ...(posthogHost ? { "import.meta.env.PUBLIC_POSTHOG_HOST": JSON.stringify(posthogHost) } : {}),
    // Local or alternate realtime Worker during development.
    ...(syncUrl ? { "import.meta.env.PUBLIC_SYNC_URL": JSON.stringify(syncUrl) } : {}),
  },
  // Long-lived vendors live in their own content-hashed chunks. A release that
  // only changes app code or copy then re-downloads `index` instead of the
  // whole eager bundle. Workspace libraries resolve to `packages/*/dist`; the
  // `node_modules` alternates keep the groups working if ever installed instead.
  build: {
    outDir: "dist",
    assetsDir: "static",
    emptyOutDir: true,
    rolldownOptions: {
      output: {
        manualChunks: resolveChunkName,
      },
    },
  },
  server: {
    port: 3201,
  },
  preview: {
    port: 3201,
  },
});
