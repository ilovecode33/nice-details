import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join, relative } from "node:path";
import type { Checkpoint } from "../types";

const HISTORICAL_TOOL_RE = /\b(rsbuild|rspack|rslib|rstest|bun test|bun fmt)\b/i;

/**
 * Workspace naming, historical tools, Vite & tsdown & tsconfig conventions.
 * Includes `vite-public-env-define`: every PUBLIC_* var read via
 * import.meta.env in app src must be mapped in vite.config define.
 */
export const workspaceConventions: Checkpoint = ({ root, appFiles, allSrcFiles, fail }) => {
  for (const pkgJson of [
    join(root, "package.json"),
    ...allSrcFiles.filter((f) => basename(f) === "package.json"),
  ]) {
    const rel = relative(root, pkgJson);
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

  for (const appName of readdirSync(join(root, "apps"))) {
    const appDir = join(root, "apps", appName);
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
      const rel = relative(root, file);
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
    // Every web app ships a favicon (svg + ico in public/, linked from
    // index.html); API-only workers without an index.html are exempt by
    // construction.
    const indexHtmlPath = join(appDir, "index.html");
    if (existsSync(indexHtmlPath)) {
      const indexHtml = readFileSync(indexHtmlPath, "utf8");
      if (!indexHtml.includes('rel="icon"')) {
        fail(
          "favicon-missing",
          `apps/${appName}/index.html must link a favicon (rel="icon") served from public/`,
        );
      }
    }
    // Apps on the design system use its Link component for anchors; raw
    // <a> tags bypass themed styling, external-link affordances, and the
    // screen-reader suffix. Router <Link> and this app's own <Link> are
    // unaffected (they do not match the raw-tag scan).
    if (appPkg.dependencies?.["@ilovecode33/ui"]) {
      for (const file of appFiles) {
        const rel = relative(root, file);
        if (
          !rel.startsWith(`apps/${appName}/src/`) ||
          !rel.endsWith(".tsx") ||
          /\.spec\.tsx?$/.test(rel)
        ) {
          continue;
        }
        if (/<a[\s>]/.test(readFileSync(file, "utf8"))) {
          fail(
            "raw-anchor",
            `${rel} uses a raw <a> tag; use Link from @ilovecode33/ui (external prop for off-site links)`,
          );
        }
      }
    }
  }

  for (const pkgName of readdirSync(join(root, "packages"))) {
    const tsdownConfig = join(root, "packages", pkgName, "tsdown.config.ts");
    if (!existsSync(tsdownConfig)) continue;
    const content = readFileSync(tsdownConfig, "utf8");
    if (!content.includes("defineLibConfig")) {
      fail(
        "tsdown-shared-config",
        `packages/${pkgName}/tsdown.config.ts must use defineLibConfig from scripts/tsdown-lib.mjs`,
      );
    }
  }

  // The pre-commit hook auto-formats staged files with Oxfmt, which is the
  // first line of defence against format-only CI failures in verify.
  const preCommitPath = join(root, ".githooks/pre-commit");
  if (!existsSync(preCommitPath)) {
    fail(
      "precommit-format-hook",
      ".githooks/pre-commit is missing (install via bun run hooks:install; it auto-formats staged files with Oxfmt)",
    );
  } else if (!readFileSync(preCommitPath, "utf8").includes("oxfmt")) {
    fail("precommit-format-hook", ".githooks/pre-commit must format staged files with oxfmt");
  }

  const tsconfigFiles = [
    join(root, "tsconfig.base.json"),
    ...allSrcFiles.filter((f) => basename(f) === "tsconfig.json"),
  ];
  for (const file of tsconfigFiles) {
    const rel = relative(root, file);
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
};
