import { randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { themeBootstrapScript } from "@ilovecode33/ui/theme";
import { resolveAppVersion } from "../../scripts/resolve-app-version.mjs";
import { htmlTagsPlugin } from "../../scripts/vite-plugins.mjs";

const apiTarget = process.env.API_TARGET ?? "http://localhost:3001";
const version = resolveAppVersion(new URL("./package.json", import.meta.url));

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
  },
  build: {
    outDir: "dist",
    assetsDir: "static",
    emptyOutDir: true,
  },
  server: {
    port: 3202,
    proxy: {
      "/api": {
        target: apiTarget,
        ws: true,
      },
      "/uploads": apiTarget,
    },
  },
  preview: {
    port: 3202,
  },
});
