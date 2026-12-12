#!/usr/bin/env bun
/**
 * Executable repository invariants converted from prose rules.
 * Run with `bun run check:rules` (also invoked by `bun run lint` and CI).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join, relative } from "node:path";

const ROOT = process.cwd();
const IGNORED_DIRS = new Set([
  "node_modules",
  "dist",
  ".turbo",
  ".git",
  "coverage",
  "generated",
  ".wrangler",
  ".cloudflare",
]);

function walk(dir: string, acc: string[] = []): string[] {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

function walkDirs(dir: string, acc: string[] = []): string[] {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name) || !entry.isDirectory()) continue;
    const full = join(dir, entry.name);
    acc.push(full);
    walkDirs(full, acc);
  }
  return acc;
}

const errors: string[] = [];
function fail(rule: string, detail: string) {
  errors.push(`[${rule}] ${detail}`);
}

const appFiles = walk(join(ROOT, "apps"));
const pkgFiles = walk(join(ROOT, "packages"));
const allSrcFiles = [...appFiles, ...pkgFiles];

// 1. Design-principle copy must not leak into end-user app source
for (const file of appFiles) {
  const rel = relative(ROOT, file);
  if (!rel.includes("/src/") || /\.spec\.tsx?$/.test(rel)) continue;
  const content = readFileSync(file, "utf8");
  const match = content.match(/mobile-first|touch-first|human-interface-guidelines|44pt/i);
  if (match) {
    fail("no-principle-copy-in-apps", `${rel} contains "${match[0]}"`);
  }
}

// 2. Mobile-first CSS: no desktop-first @media (max-width: ...) in CSS Modules
for (const file of allSrcFiles) {
  if (!file.endsWith(".module.css")) continue;
  const content = readFileSync(file, "utf8");
  if (/@media[^{]*max-width/i.test(content)) {
    fail(
      "mobile-first-css",
      `${relative(ROOT, file)} uses @media (max-width); use mobile base + @media (min-width: 768px)`,
    );
  }
}

// 3. CSS Modules & colocation: no orphan *.module.css, no styles/ or __tests__/ dirs, no new app global CSS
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
for (const file of appFiles) {
  const rel = relative(ROOT, file);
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
  const rel = relative(ROOT, file);
  if (!rel.includes("/src/") || !rel.endsWith(".module.css")) continue;
  const base = file.replace(/\.module\.css$/, "");
  if (!srcFileSet.has(`${base}.tsx`) && !srcFileSet.has(`${base}.ts`)) {
    fail("no-orphan-css-module", `${rel} has no matching .tsx/.ts component`);
  }
}
for (const dir of [...walkDirs(join(ROOT, "apps")), ...walkDirs(join(ROOT, "packages"))]) {
  const rel = relative(ROOT, dir);
  const name = basename(dir);
  if (rel.includes("/src/") && (name === "styles" || name === "__tests__")) {
    fail("colocated-files", `${rel} uses forbidden directory "${name}/"`);
  }
}

// 4. UI library component/hook colocation, exports, type-ownership, and i18n boundary
// Sheet-internal subviews split out for granularity; deliberately not public API.
const INTERNAL_UI_COMPONENTS = new Set([
  "AccentPreviewStep",
  "AccentQuestionStep",
  "PalettePreview",
  "WizardStepper",
]);
const uiComponentsDir = join(ROOT, "packages/ui/src/components");
const uiComponentsIndex = readFileSync(join(uiComponentsDir, "index.ts"), "utf8");
for (const entry of readdirSync(uiComponentsDir)) {
  if (!entry.endsWith(".tsx") || entry.endsWith(".spec.tsx")) continue;
  const name = basename(entry, ".tsx");
  if (!existsSync(join(uiComponentsDir, `${name}.spec.tsx`))) {
    fail("ui-component-spec", `packages/ui/src/components/${entry} is missing ${name}.spec.tsx`);
  }
  if (!INTERNAL_UI_COMPONENTS.has(name) && !new RegExp(`\\b${name}\\b`).test(uiComponentsIndex)) {
    fail("ui-component-export", `${name} is not exported from packages/ui/src/components/index.ts`);
  }
}

const uiHooksDir = join(ROOT, "packages/ui/src/hooks");
for (const entry of readdirSync(uiHooksDir)) {
  if (!entry.endsWith(".ts") || entry.endsWith(".spec.ts") || entry === "index.ts") continue;
  const name = basename(entry, ".ts");
  if (
    !existsSync(join(uiHooksDir, `${name}.spec.ts`)) &&
    !existsSync(join(uiHooksDir, `${name}.spec.tsx`))
  ) {
    fail("ui-hook-spec", `packages/ui/src/hooks/${entry} is missing ${name}.spec.ts(x)`);
  }
}

for (const idxPath of ["packages/ui/src/index.ts", "packages/ui-core/src/index.ts"]) {
  const content = readFileSync(join(ROOT, idxPath), "utf8");
  if (/export\s+.*from\s+["']@ilovecode33\/ui-types["']/.test(content)) {
    fail("ui-types-boundary", `${idxPath} must not re-export from @ilovecode33/ui-types`);
  }
}

const I18N_PKG_RE = /^(i18next|react-i18next|react-intl|@formatjs\/|@lingui\/)/;
for (const pkgPath of ["packages/ui/package.json", "packages/ui-core/package.json"]) {
  const pkg = JSON.parse(readFileSync(join(ROOT, pkgPath), "utf8")) as {
    dependencies?: Record<string, string>;
  };
  for (const dep of Object.keys(pkg.dependencies ?? {})) {
    if (I18N_PKG_RE.test(dep)) {
      fail("ui-no-i18n-dep", `${pkgPath} must not depend on i18n package "${dep}"`);
    }
  }
}

// 5. Workspace naming, historical tools, Vite & tsdown & tsconfig conventions
const HISTORICAL_TOOL_RE = /\b(rsbuild|rspack|rslib|rstest|bun test|bun fmt)\b/i;
for (const pkgJson of [
  join(ROOT, "package.json"),
  ...allSrcFiles.filter((f) => basename(f) === "package.json"),
]) {
  const rel = relative(ROOT, pkgJson);
  const raw = readFileSync(pkgJson, "utf8");
  const pkg = JSON.parse(raw) as { name?: string };
  if (rel !== "package.json" && !pkg.name?.startsWith("@ilovecode33/")) {
    fail("workspace-scope", `${rel} name "${pkg.name}" must start with @ilovecode33/`);
  }
  const match = raw.match(HISTORICAL_TOOL_RE);
  if (match) {
    fail("no-historical-tools", `${rel} references retired tool "${match[0]}"`);
  }
}

for (const appName of readdirSync(join(ROOT, "apps"))) {
  const appDir = join(ROOT, "apps", appName);
  const viteConfig = join(appDir, "vite.config.ts");
  if (!existsSync(viteConfig)) continue;
  const content = readFileSync(viteConfig, "utf8");
  if (!content.includes('assetsDir: "static"')) {
    fail("vite-assets-dir", `apps/${appName}/vite.config.ts must set assetsDir: "static"`);
  }
  const envDts = join(appDir, "src/env.d.ts");
  if (!existsSync(envDts) || !readFileSync(envDts, "utf8").includes("vite/client")) {
    fail(
      "vite-env-dts",
      `apps/${appName}/src/env.d.ts must include /// <reference types="vite/client" />`,
    );
  }
  const appPkg = JSON.parse(readFileSync(join(appDir, "package.json"), "utf8")) as {
    dependencies?: Record<string, string>;
  };
  if (appPkg.dependencies?.["@ilovecode33/ui"] && !content.includes("themeBootstrapScript")) {
    fail(
      "theme-before-paint",
      `apps/${appName}/vite.config.ts uses @ilovecode33/ui without themeBootstrapScript()`,
    );
  }
  // Vite only exposes VITE_* vars via import.meta.env by default; every
  // PUBLIC_* var read in app src must be mapped in vite.config define, or it
  // silently bakes as undefined (e.g. a dead PostHog transport in production).
  const usedPublicEnv = new Set<string>();
  for (const file of appFiles) {
    const rel = relative(ROOT, file);
    if (!rel.startsWith(`apps/${appName}/src/`) || /\.spec\.tsx?$/.test(rel)) continue;
    for (const match of readFileSync(file, "utf8").matchAll(
      /import\.meta\.env\.(PUBLIC_[A-Z_]+)/g,
    )) {
      usedPublicEnv.add(match[1]);
    }
  }
  for (const name of usedPublicEnv) {
    if (!content.includes(`"import.meta.env.${name}"`)) {
      fail(
        "vite-public-env-define",
        `apps/${appName}/src reads import.meta.env.${name} but apps/${appName}/vite.config.ts does not map it in define`,
      );
    }
  }
}

for (const pkgName of readdirSync(join(ROOT, "packages"))) {
  const tsdownConfig = join(ROOT, "packages", pkgName, "tsdown.config.ts");
  if (!existsSync(tsdownConfig)) continue;
  const content = readFileSync(tsdownConfig, "utf8");
  if (!content.includes("defineLibConfig")) {
    fail(
      "tsdown-shared-config",
      `packages/${pkgName}/tsdown.config.ts must use defineLibConfig from scripts/tsdown-lib.mjs`,
    );
  }
}

const tsconfigFiles = [
  join(ROOT, "tsconfig.base.json"),
  ...allSrcFiles.filter((f) => basename(f) === "tsconfig.json"),
];
for (const file of tsconfigFiles) {
  const rel = relative(ROOT, file);
  const content = readFileSync(file, "utf8");
  if (content.includes('"baseUrl"')) {
    fail("tsconfig-no-baseurl", `${rel} contains "baseUrl" (removed in TypeScript 7)`);
  }
  if (
    rel.startsWith("apps/") &&
    rel !== "apps/ui-landing/tsconfig.json" &&
    content.includes('"paths"')
  ) {
    fail("tsconfig-no-app-paths", `${rel} must not map workspace paths; resolve from dist/`);
  }
}

// 6. Caching (turbo.json, _headers) and CI / Deploy workflow invariants
const rootTurbo = JSON.parse(readFileSync(join(ROOT, "turbo.json"), "utf8")) as {
  tasks?: Record<string, { env?: string[]; outputs?: string[]; cache?: boolean }>;
};
if ((rootTurbo.tasks?.build?.env?.length ?? 0) > 0) {
  fail(
    "turbo-root-env",
    "root turbo.json build task must not declare env keys (use apps/*/turbo.json)",
  );
}
if (!rootTurbo.tasks?.build?.outputs?.includes("dist/**")) {
  fail("turbo-build-outputs", 'root turbo.json build task must include "dist/**" in outputs');
}
if (rootTurbo.tasks?.dev?.cache !== false || rootTurbo.tasks?.clean?.cache !== false) {
  fail("turbo-no-cache", "root turbo.json dev and clean tasks must set cache: false");
}

for (const appName of readdirSync(join(ROOT, "apps"))) {
  const headersPath = join(ROOT, "apps", appName, "public/_headers");
  if (!existsSync(headersPath)) continue;
  const content = readFileSync(headersPath, "utf8");
  if (!/\/static\/\*\s*\n\s*Cache-Control:[^\n]*immutable/.test(content)) {
    fail(
      "cdn-static-immutable",
      `apps/${appName}/public/_headers must cache /static/* as immutable`,
    );
  }
  if (/\/(index\.html|sw\.js)\s*\n\s*Cache-Control:[^\n]*immutable/.test(content)) {
    fail(
      "cdn-no-immutable-html-sw",
      `apps/${appName}/public/_headers must not mark index.html or sw.js immutable`,
    );
  }
}

const workflowsDir = join(ROOT, ".github/workflows");
for (const wf of readdirSync(workflowsDir).filter((f) => f.endsWith(".yml"))) {
  const content = readFileSync(join(workflowsDir, wf), "utf8");
  if (wf.startsWith("deploy-")) {
    if (!content.includes("workflow_dispatch")) {
      fail("deploy-workflow-dispatch", `.github/workflows/${wf} must include workflow_dispatch`);
    }
    if (!content.includes("cancel-in-progress: false")) {
      fail("deploy-non-cancelling", `.github/workflows/${wf} must set cancel-in-progress: false`);
    }
  }
  if (content.includes("turbo run")) {
    for (const key of ["TURBO_TOKEN", "TURBO_TEAM", "TURBO_API"]) {
      if (!content.includes(key)) {
        fail(
          "turbo-remote-cache-env",
          `.github/workflows/${wf} runs turbo without forwarding ${key}`,
        );
      }
    }
  }
}

// Every browser-facing frontend app runs the shared Lighthouse action on both
// its preview and production deploy workflows; the summary lands in the PR
// preview comment. Dropping the step silently loses performance signal.
const LIGHTHOUSE_WORKFLOWS = [
  "deploy-blog.yml",
  "deploy-cat-gallery.yml",
  "deploy-okr-web.yml",
  "deploy-ui-landing.yml",
  "preview-blog.yml",
  "preview-cat-auth.yml",
  "preview-okr-web.yml",
  "preview-ui-landing.yml",
];
for (const wf of LIGHTHOUSE_WORKFLOWS) {
  const wfPath = join(workflowsDir, wf);
  if (!existsSync(wfPath)) {
    fail(
      "lighthouse-coverage",
      `.github/workflows/${wf} is missing (expected Lighthouse coverage for a frontend app)`,
    );
  } else if (!readFileSync(wfPath, "utf8").includes("./.github/actions/lighthouse")) {
    fail("lighthouse-coverage", `.github/workflows/${wf} must run ./.github/actions/lighthouse`);
  }
}

// The cat preview Lighthouse audit must run against seeded mock content, not
// an empty gallery: without photos the audit measures only the app shell and
// its scores are inflated by construction. The seed step must run first.
{
  const previewCatAuth = readFileSync(join(workflowsDir, "preview-cat-auth.yml"), "utf8");
  const seedAt = previewCatAuth.indexOf("seed-lighthouse-mock");
  const lighthouseAt = previewCatAuth.indexOf("./.github/actions/lighthouse");
  if (seedAt === -1 || lighthouseAt === -1 || seedAt > lighthouseAt) {
    fail(
      "lighthouse-mock-seed",
      ".github/workflows/preview-cat-auth.yml must seed the mock gallery (seed-lighthouse-mock) before running Lighthouse",
    );
  }
}

if (errors.length > 0) {
  console.error(
    `Repository rule check failed (${errors.length} violation${errors.length === 1 ? "" : "s"}):\n`,
  );
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log("Repository rule check passed (0 violations).");
