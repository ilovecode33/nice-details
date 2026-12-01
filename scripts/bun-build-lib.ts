/**
 * Shared bundleless library builder for `@ilovecode33/*` workspace packages.
 *
 * Replaces `@rslib/core`: transpiles `src/**` (excluding specs and snapshots)
 * into `dist/` without bundling so per-module imports and CSS Module imports
 * stay attached to each component, bundles standalone CSS entries (resolving
 * `@import`s such as `@ilovecode33/ui-tokens/styles.css`), copies `.module.css`
 * files verbatim, and emits `.d.ts` files via `tsc` unless `--no-dts` is set.
 *
 * Writes into `dist/` in place without cleaning so concurrent dev watchers
 * reading `dist/` never hit missing modules during a rebuild.
 */
import { existsSync, mkdirSync, readdirSync, rmSync, watch } from "node:fs";
import { dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = fileURLToPath(new URL("..", import.meta.url));
const TSC_BIN = join(REPO_ROOT, "node_modules", ".bin", "tsc");

const MODULE_EXTS = new Set([".ts", ".tsx", ".js", ".jsx", ".mts", ".mjs"]);
const RESOLVE_EXTS = [".ts", ".tsx", ".js", ".jsx", ".mts", ".mjs"];

interface Sources {
  modules: string[];
  cssModules: string[];
  css: string[];
}

function isIgnoredSource(relPath: string): boolean {
  const normalized = relPath.replaceAll("\\", "/");
  if (normalized.includes("/__snapshots__/") || normalized.startsWith("__snapshots__/")) {
    return true;
  }
  if (/\.(spec|test)\.[^.]+$/.test(normalized)) return true;
  if (normalized.endsWith(".d.ts") || normalized.endsWith(".d.mts")) return true;
  return false;
}

function collectSources(srcDir: string): Sources {
  const sources: Sources = { modules: [], cssModules: [], css: [] };

  const visit = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const fullPath = join(dir, entry.name);
      if (entry.isDirectory()) {
        visit(fullPath);
        continue;
      }
      if (!entry.isFile()) continue;
      const rel = relative(srcDir, fullPath);
      if (isIgnoredSource(rel)) continue;

      if (entry.name.endsWith(".module.css")) {
        sources.cssModules.push(fullPath);
      } else if (entry.name.endsWith(".css")) {
        sources.css.push(fullPath);
      } else if (MODULE_EXTS.has(extname(entry.name))) {
        sources.modules.push(fullPath);
      }
    }
  };

  if (existsSync(srcDir)) visit(srcDir);
  return sources;
}

/** Resolves a relative extensionless specifier against `src/` to `.js` or `/index.js`. */
function resolveRelativeJsSpecifier(srcFile: string, specifier: string): string {
  if (!specifier.startsWith("./") && !specifier.startsWith("../")) return specifier;
  if (/\.(js|mjs|cjs|json|css)$/i.test(specifier)) return specifier;

  const base = resolve(dirname(srcFile), specifier);
  for (const ext of RESOLVE_EXTS) {
    if (existsSync(`${base}${ext}`)) return `${specifier}.js`;
  }
  for (const ext of RESOLVE_EXTS) {
    if (existsSync(join(base, `index${ext}`))) {
      return `${specifier.replace(/\/+$/, "")}/index.js`;
    }
  }
  return specifier;
}

async function rewriteRelativeImports(srcDir: string, distDir: string, modules: string[]) {
  const importPattern = /((?:from|import)\s*\(?\s*)(["'])(\.\.?\/[^"']+)\2/g;

  await Promise.all(
    modules.map(async (srcFile) => {
      const rel = relative(srcDir, srcFile);
      const outRel = rel.replace(/\.(tsx?|jsx?|mts|mjs)$/, ".js");
      const outPath = join(distDir, outRel);
      if (!existsSync(outPath)) return;

      const content = await Bun.file(outPath).text();
      const rewritten = content.replace(
        importPattern,
        (_match, prefix: string, quote: string, spec: string) =>
          `${prefix}${quote}${resolveRelativeJsSpecifier(srcFile, spec)}${quote}`,
      );
      if (rewritten !== content) {
        await Bun.write(outPath, rewritten);
      }
    }),
  );
}

function pruneSpecDeclarations(dir: string): void {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      pruneSpecDeclarations(fullPath);
    } else if (/\.(spec|test)\.d\.[^.]+$/.test(entry.name)) {
      rmSync(fullPath, { force: true });
    }
  }
}

async function buildOnce(pkgRoot: string, emitDts: boolean): Promise<boolean> {
  const start = performance.now();
  const srcDir = join(pkgRoot, "src");
  const distDir = join(pkgRoot, "dist");
  mkdirSync(distDir, { recursive: true });

  const sources = collectSources(srcDir);

  if (sources.modules.length > 0) {
    const relModules = sources.modules.map((file) => relative(pkgRoot, file));
    const proc = Bun.spawnSync(
      [
        process.execPath,
        "build",
        "--no-bundle",
        "--format",
        "esm",
        "--target",
        "browser",
        "--root",
        "src",
        "--outdir",
        "dist",
        ...relModules,
      ],
      {
        cwd: pkgRoot,
        env: { ...process.env, NODE_ENV: "production" },
        stdout: "pipe",
        stderr: "pipe",
      },
    );
    if (proc.exitCode !== 0) {
      const stderr = proc.stderr.toString().trim();
      const stdout = proc.stdout.toString().trim();
      console.error(stderr || stdout || "bun build --no-bundle failed");
      return false;
    }
    await rewriteRelativeImports(srcDir, distDir, sources.modules);
  }

  for (const cssModule of sources.cssModules) {
    const outPath = join(distDir, relative(srcDir, cssModule));
    mkdirSync(dirname(outPath), { recursive: true });
    await Bun.write(outPath, Bun.file(cssModule));
  }

  if (sources.css.length > 0) {
    const cssResult = await Bun.build({
      entrypoints: sources.css,
      outdir: distDir,
      root: srcDir,
      naming: "[dir]/[name].[ext]",
    });
    if (!cssResult.success) {
      for (const log of cssResult.logs) console.error(log);
      return false;
    }
  }

  if (emitDts && existsSync(join(pkgRoot, "tsconfig.json"))) {
    const tscProc = Bun.spawnSync(
      [TSC_BIN, "--noEmit", "false", "--declaration", "--emitDeclarationOnly", "--outDir", "dist"],
      {
        cwd: pkgRoot,
        stdout: "pipe",
        stderr: "pipe",
      },
    );
    if (tscProc.exitCode !== 0) {
      const out = tscProc.stdout.toString().trim();
      const err = tscProc.stderr.toString().trim();
      console.error(out || err || "tsc --emitDeclarationOnly failed");
      return false;
    }
    pruneSpecDeclarations(distDir);
  }

  const elapsed = (performance.now() - start).toFixed(0);
  const pkgName = JSON.parse(await Bun.file(join(pkgRoot, "package.json")).text()).name as string;
  console.log(`Built ${pkgName} in ${elapsed}ms`);
  return true;
}

const args = new Set(process.argv.slice(2));
const watchMode = args.has("--watch");
const emitDts = !args.has("--no-dts");
const pkgRoot = process.cwd();

const ok = await buildOnce(pkgRoot, emitDts);
if (!ok && !watchMode) {
  process.exit(1);
}

if (watchMode) {
  const srcDir = join(pkgRoot, "src");
  let timer: ReturnType<typeof setTimeout> | null = null;
  let running = false;
  let pending = false;

  const schedule = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(async () => {
      if (running) {
        pending = true;
        return;
      }
      running = true;
      try {
        await buildOnce(pkgRoot, emitDts);
      } finally {
        running = false;
        if (pending) {
          pending = false;
          schedule();
        }
      }
    }, 60);
  };

  const watcher = watch(srcDir, { recursive: true }, (_event, filename) => {
    if (!filename || isIgnoredSource(filename)) return;
    schedule();
  });

  const shutdown = () => {
    watcher.close();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
