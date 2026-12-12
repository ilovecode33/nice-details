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
  tasks?: Record<
    string,
    { dependsOn?: string[]; env?: string[]; outputs?: string[]; cache?: boolean }
  >;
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
  "deploy-dev-dashboard.yml",
  "deploy-okr-web.yml",
  "deploy-ui-landing.yml",
  "preview-blog.yml",
  "preview-cat-auth.yml",
  "preview-dev-dashboard.yml",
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

// 7. Task-graph invariants (04-workflow/08-task-graph.md)
// A serial edge must cite its justification: data, control, shared-state, or
// fail-fast economics. Only mechanically decidable invariants live here; the
// rest of the rule is reviewed, not linted.

type TurboTask = { dependsOn?: string[] };
const rootTasks = (rootTurbo.tasks ?? {}) as Record<string, TurboTask>;

// Effective task graph for one workspace: package tasks merge over the root
// template per task (Turbo `extends: ["//"]` semantics), so an override that
// redeclares `dependsOn` without `^build` silently drops the inherited edge.
function mergedTasks(override: Record<string, TurboTask>): Record<string, TurboTask> {
  const merged: Record<string, TurboTask> = {};
  for (const name of new Set([...Object.keys(rootTasks), ...Object.keys(override)])) {
    merged[name] = { ...rootTasks[name], ...override[name] };
  }
  return merged;
}

function checkTaskGraph(label: string, merged: Record<string, TurboTask>) {
  for (const [task, def] of Object.entries(merged)) {
    for (const dep of def.dependsOn ?? []) {
      const target = dep.startsWith("^") ? dep.slice(1) : dep;
      if (!(target in merged)) {
        fail(
          "task-graph-dangling-edge",
          `${label} task "${task}" dependsOn "${dep}", but no such task exists in the merged graph`,
        );
      }
    }
  }
  // Cycle check over same-package edges. `^name` edges point at dependency
  // packages' tasks (external nodes), so they can never close a local cycle.
  const state = new Map<string, "visiting" | "done">();
  const visit = (task: string, trail: string[]): void => {
    if (state.get(task) === "done") return;
    if (state.get(task) === "visiting") {
      fail("task-graph-cycle", `${label} task graph has a cycle: ${[...trail, task].join(" -> ")}`);
      return;
    }
    state.set(task, "visiting");
    for (const dep of merged[task]?.dependsOn ?? []) {
      if (!dep.startsWith("^") && dep in merged) visit(dep, [...trail, task]);
    }
    state.set(task, "done");
  };
  for (const task of Object.keys(merged)) visit(task, []);
  // Tasks that consume workspace dependencies' built output must keep the
  // `^build` edge in the merged graph; without it they typecheck/test/dev
  // against stale dist/ and fail (or pass) nondeterministically.
  for (const task of ["build", "typecheck", "test", "dev"]) {
    if (task in merged && !(merged[task].dependsOn ?? []).includes("^build")) {
      fail(
        "task-graph-missing-build-edge",
        `${label} task "${task}" must keep dependsOn "^build" in the merged graph`,
      );
    }
  }
}

checkTaskGraph("turbo.json", rootTasks);
const turboOverrideFiles = [
  ...appFiles.filter((f) => basename(f) === "turbo.json"),
  ...pkgFiles.filter((f) => basename(f) === "turbo.json"),
];
for (const file of turboOverrideFiles) {
  const rel = relative(ROOT, file);
  const pkg = JSON.parse(readFileSync(file, "utf8")) as {
    tasks?: Record<string, TurboTask>;
  };
  checkTaskGraph(rel, mergedTasks(pkg.tasks ?? {}));
}

// Root scripts are the verification entrypoints. A `&&` chain asserts a total
// order; independent checks belong in one parallel wave
// (scripts/run-parallel.ts). Surviving chains must be allowlisted here with
// the edge justification from the task-graph rule.
const SERIAL_SCRIPT_ALLOWLIST: Record<string, string> = {
  "test:coverage":
    "data: coverage:check reads the coverage output that test:coverage:collect writes",
  "version:packages":
    "shared-state: format must run after changeset version rewrites versioned files",
};
const rootPkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as {
  scripts?: Record<string, string>;
};
const rootScripts = rootPkg.scripts ?? {};
for (const [name, def] of Object.entries(rootScripts)) {
  if (def.includes("&&") && !(name in SERIAL_SCRIPT_ALLOWLIST)) {
    fail(
      "serial-script-chain",
      `package.json script "${name}" chains commands with && without a task-graph justification; ` +
        "run independent checks via scripts/run-parallel.ts or allowlist the edge in check-repo-rules.ts",
    );
  }
}
for (const name of Object.keys(SERIAL_SCRIPT_ALLOWLIST)) {
  if (!(rootScripts[name] ?? "").includes("&&")) {
    fail(
      "serial-script-allowlist",
      `SERIAL_SCRIPT_ALLOWLIST entry "${name}" no longer matches a && chain in package.json; remove the stale justification`,
    );
  }
}

// CI jobs are the parallel-wave layer of the workflow graph. Primary
// verification jobs must stay independent; only the stable aggregator may
// `needs` another job, and only to report its result as the required check.
// Steps inside one job are a setup pipeline and are intentionally not policed
// here — splitting them into jobs duplicates setup cost and is a measured
// trade-off (see 08-task-graph.md), not an invariant.
const CI_AGGREGATOR_JOBS: Record<string, string> = {
  e2e: "stable required-check name aggregating the e2e-suite matrix result",
};
const ciWorkflow = readFileSync(join(ROOT, ".github/workflows/ci.yml"), "utf8");
const jobNeeds = new Map<string, string[]>();
{
  let inJobs = false;
  let currentJob: string | null = null;
  let collectingNeeds = false;
  for (const line of ciWorkflow.split("\n")) {
    if (/^jobs:$/.test(line)) {
      inJobs = true;
      continue;
    }
    if (!inJobs) continue;
    const jobMatch = line.match(/^ {2}([\w-]+):$/);
    if (jobMatch) {
      currentJob = jobMatch[1];
      jobNeeds.set(currentJob, []);
      collectingNeeds = false;
      continue;
    }
    if (!currentJob) continue;
    const needsMatch = line.match(/^ {4}needs:\s*(.*)$/);
    if (needsMatch) {
      const value = needsMatch[1].trim();
      const needs = jobNeeds.get(currentJob)!;
      if (value.startsWith("[")) {
        needs.push(
          ...value
            .replace(/[[\]]/g, "")
            .split(",")
            .map((s) => s.trim().replace(/^["']|["']$/g, ""))
            .filter(Boolean),
        );
        collectingNeeds = false;
      } else if (value) {
        needs.push(value.replace(/^["']|["']$/g, ""));
        collectingNeeds = false;
      } else {
        collectingNeeds = true;
      }
      continue;
    }
    if (collectingNeeds) {
      const itemMatch = line.match(/^ {6}-\s*(.+)$/);
      if (itemMatch) {
        jobNeeds.get(currentJob)!.push(itemMatch[1].trim().replace(/^["']|["']$/g, ""));
      } else if (line.trim()) {
        collectingNeeds = false;
      }
    }
  }
}
if (jobNeeds.size === 0) {
  fail("ci-job-serialization", "could not parse any jobs from .github/workflows/ci.yml");
}
for (const [job, needs] of jobNeeds) {
  for (const target of needs) {
    if (!jobNeeds.has(target)) {
      fail(
        "ci-job-serialization",
        `.github/workflows/ci.yml job "${job}" needs unknown job "${target}"`,
      );
    }
  }
  if (needs.length > 0 && !(job in CI_AGGREGATOR_JOBS)) {
    fail(
      "ci-job-serialization",
      `.github/workflows/ci.yml job "${job}" declares needs (${needs.join(", ")}); ` +
        "verification jobs must stay parallel — only an aggregator job may needs another (see CI_AGGREGATOR_JOBS)",
    );
  }
}

// Every ai-rules document must be reachable from the index; an unindexed rule
// is undiscoverable by agents and therefore unenforced.
const aiRulesDir = join(ROOT, "packages/ai-rules");
const aiRulesIndex = readFileSync(join(aiRulesDir, "README.md"), "utf8");
for (const file of walk(aiRulesDir)) {
  if (!file.endsWith(".md")) continue;
  if (["README.md", "CHANGELOG.md"].includes(basename(file))) continue;
  const rel = relative(aiRulesDir, file);
  if (!aiRulesIndex.includes(`(${rel})`)) {
    fail(
      "ai-rules-index",
      `packages/ai-rules/${rel} is not linked from packages/ai-rules/README.md`,
    );
  }
}
for (const link of aiRulesIndex.matchAll(/\]\(([^)]+\.md)\)/g)) {
  const target = join(aiRulesDir, link[1]);
  if (!existsSync(target)) {
    fail("ai-rules-index", `packages/ai-rules/README.md links missing file "${link[1]}"`);
  }
}

// Logging/telemetry coverage (see 06-infrastructure-toolchain.md section 7):
// every deployable browser app wires src/telemetry.ts through
// @ilovecode33/logger + @ilovecode33/telemetry and initializes it from its
// entry; every deployed Worker logs through createServerLogger (console +
// PostHog forwarding); libraries must not depend on either package — apps
// compose them.
const BROWSER_TELEMETRY_APPS = ["blog", "cat-gallery", "dev-dashboard", "okr-web", "ui-landing"];
for (const appName of BROWSER_TELEMETRY_APPS) {
  const base = join(ROOT, "apps", appName);
  const telemetryPath = join(base, "src/telemetry.ts");
  if (!existsSync(telemetryPath)) {
    fail(
      "logging-telemetry-coverage",
      `apps/${appName} must have src/telemetry.ts wiring @ilovecode33/logger + @ilovecode33/telemetry`,
    );
    continue;
  }
  const telemetry = readFileSync(telemetryPath, "utf8");
  if (!telemetry.includes('from "@ilovecode33/logger"')) {
    fail(
      "logging-telemetry-coverage",
      `apps/${appName}/src/telemetry.ts must import @ilovecode33/logger`,
    );
  }
  if (!telemetry.includes('from "@ilovecode33/telemetry"')) {
    fail(
      "logging-telemetry-coverage",
      `apps/${appName}/src/telemetry.ts must import @ilovecode33/telemetry`,
    );
  }
  const mainEntry = readFileSync(join(base, "src/main.tsx"), "utf8");
  if (!mainEntry.includes('from "./telemetry"')) {
    fail(
      "logging-telemetry-coverage",
      `apps/${appName}/src/main.tsx must initialize telemetry from ./telemetry`,
    );
  }
  const pkg = JSON.parse(readFileSync(join(base, "package.json"), "utf8")) as {
    dependencies?: Record<string, string>;
  };
  for (const dep of ["@ilovecode33/logger", "@ilovecode33/telemetry"]) {
    if (!pkg.dependencies?.[dep]) {
      fail("logging-telemetry-coverage", `apps/${appName}/package.json must depend on ${dep}`);
    }
  }
}
const WORKER_TELEMETRY_APPS = [
  "auth-gatekeeper",
  "blog-api",
  "cat-gallery",
  "dev-dashboard",
  "okr-realtime",
];
for (const appName of WORKER_TELEMETRY_APPS) {
  const appBase = join(ROOT, "apps", appName);
  const hasServerLogger = walk(appBase).some(
    (file) =>
      file.endsWith(".ts") &&
      !file.includes("/node_modules/") &&
      !/\.spec\.tsx?$/.test(file) &&
      readFileSync(file, "utf8").includes("createServerLogger"),
  );
  if (!hasServerLogger) {
    fail(
      "logging-telemetry-coverage",
      `apps/${appName} Worker must log via createServerLogger from @ilovecode33/telemetry`,
    );
  }
  const pkg = JSON.parse(readFileSync(join(appBase, "package.json"), "utf8")) as {
    dependencies?: Record<string, string>;
  };
  if (!pkg.dependencies?.["@ilovecode33/telemetry"]) {
    fail(
      "logging-telemetry-coverage",
      `apps/${appName}/package.json must depend on @ilovecode33/telemetry`,
    );
  }
}
for (const pkgName of readdirSync(join(ROOT, "packages"))) {
  if (pkgName === "logger" || pkgName === "telemetry") continue;
  const pkgPath = join(ROOT, "packages", pkgName, "package.json");
  if (!existsSync(pkgPath)) continue;
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as {
    dependencies?: Record<string, string>;
  };
  for (const dep of ["@ilovecode33/logger", "@ilovecode33/telemetry"]) {
    if (pkg.dependencies?.[dep]) {
      fail(
        "logging-telemetry-coverage",
        `packages/${pkgName} must not depend on ${dep}; logging/telemetry composition belongs to apps`,
      );
    }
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
