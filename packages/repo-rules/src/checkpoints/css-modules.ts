import { basename, join, relative } from "node:path";
import { walkDirs } from "../context";
import type { Checkpoint } from "../types";

const LEGACY_APP_GLOBAL_CSS = new Set([
  "apps/ui-landing/src/app.css",
  // Imported parts of app.css / ComponentReference.module.css (ui-landing split).
  "apps/ui-landing/src/appHero.css",
  "apps/ui-landing/src/appPhotoWall.css",
  "apps/ui-landing/src/referenceShell.css",
  "apps/ui-landing/src/referencePreview.css",
  "apps/ui-landing/src/referenceProps.css",
  "apps/editor/src/styles.css",
]);

/**
 * CSS Modules & colocation: no orphan *.module.css, no styles/ or __tests__/
 * dirs, no new app global CSS.
 */
export const cssModules: Checkpoint = ({ root, appFiles, allSrcFiles, fail }) => {
  for (const file of appFiles) {
    const rel = relative(root, file);
    if (rel.includes("/src/") && rel.endsWith(".css") && !rel.endsWith(".module.css")) {
      if (!LEGACY_APP_GLOBAL_CSS.has(rel)) {
        fail("css-modules-only", `${rel} is a non-module stylesheet inside an app`);
      }
    }
  }
  // Compare against walked file names, not existsSync: case-insensitive
  // filesystems (macOS) would mask App.tsx vs app.module.css mismatches that
  // fail on Linux CI.
  const srcFileSet = new Set(allSrcFiles);
  for (const file of allSrcFiles) {
    const rel = relative(root, file);
    if (!rel.includes("/src/") || !rel.endsWith(".module.css")) continue;
    const base = file.replace(/\.module\.css$/, "");
    if (!srcFileSet.has(`${base}.tsx`) && !srcFileSet.has(`${base}.ts`)) {
      fail("no-orphan-css-module", `${rel} has no matching .tsx/.ts component`);
    }
  }
  for (const dir of [...walkDirs(join(root, "apps")), ...walkDirs(join(root, "packages"))]) {
    const rel = relative(root, dir);
    const name = basename(dir);
    if (rel.includes("/src/") && (name === "styles" || name === "__tests__")) {
      fail("colocated-files", `${rel} uses forbidden directory "${name}/"`);
    }
  }
};
