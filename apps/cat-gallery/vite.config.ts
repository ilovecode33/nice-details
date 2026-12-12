import { randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { themeBootstrapScript } from "@ilovecode33/ui/theme";
import { resolveAppVersion } from "../../scripts/resolve-app-version.mjs";
import { htmlTagsPlugin } from "../../scripts/vite-plugins.mjs";

const version = resolveAppVersion(new URL("./package.json", import.meta.url));

const appEnv = process.env.PUBLIC_APP_ENV ?? "";
const prNumber = process.env.PUBLIC_PR_NUMBER ?? "";
const posthogKey = process.env.PUBLIC_POSTHOG_KEY ?? "";
const posthogHost = process.env.PUBLIC_POSTHOG_HOST ?? "";

/**
 * Emits /version.json after every build. The frontend polls this file and
 * reloads automatically when the id changes, so a new deployment reaches
 * already-open tabs without a manual refresh.
 */
function versionManifestPlugin(): Plugin {
  let outDir = "dist";
  return {
    name: "version-manifest",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      mkdirSync(outDir, { recursive: true });
      const manifest = {
        id: randomUUID(),
        version,
        builtAt: new Date().toISOString(),
      };
      writeFileSync(join(outDir, "version.json"), JSON.stringify(manifest));
    },
  };
}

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
    versionManifestPlugin(),
  ],
  define: {
    // Baked in at build time; available as a global in app code.
    __APP_VERSION__: JSON.stringify(version),
    // Vite only exposes VITE_* vars via import.meta.env by default, so every
    // PUBLIC_* var the app reads must be mapped here explicitly (same pattern
    // as ui-landing/okr-web); unmapped vars silently bake as undefined.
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
  optimizeDeps: {
    // @jsquash/webp loads its WASM via import.meta.url-relative paths,
    // which breaks when Vite prebundles it in dev.
    exclude: ["@jsquash/webp"],
  },
  server: {
    port: 3203,
    // No /api proxy: the Cloudflare Vite plugin runs the Worker itself
    // (via cloudflare.config.ts) inside the Vite dev server.
  },
  preview: {
    port: 3203,
  },
});
