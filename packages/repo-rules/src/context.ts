import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { CheckContext, TurboConfigLike } from "./types";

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

export function walk(dir: string, acc: string[] = []): string[] {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

export function walkDirs(dir: string, acc: string[] = []): string[] {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name) || !entry.isDirectory()) continue;
    const full = join(dir, entry.name);
    acc.push(full);
    walkDirs(full, acc);
  }
  return acc;
}

/**
 * Find the enclosing repository root: the nearest ancestor (starting at
 * `startDir`) whose package.json declares workspaces and that carries a
 * root turbo.json. Falls back to `startDir` when no ancestor matches.
 */
export function findRepoRoot(startDir: string): string {
  let dir = startDir;
  for (;;) {
    const pkgPath = join(dir, "package.json");
    if (existsSync(pkgPath) && existsSync(join(dir, "turbo.json"))) {
      try {
        const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as { workspaces?: unknown };
        if (pkg.workspaces) return dir;
      } catch {
        // Keep ascending; a malformed ancestor is not the root.
      }
    }
    const parent = join(dir, "..");
    if (parent === dir) return startDir;
    dir = parent;
  }
}

export function createContext(root: string): CheckContext {
  const appFiles = walk(join(root, "apps"));
  const pkgFiles = walk(join(root, "packages"));
  const turboPath = join(root, "turbo.json");
  const rootTurbo: TurboConfigLike = existsSync(turboPath)
    ? (JSON.parse(readFileSync(turboPath, "utf8")) as TurboConfigLike)
    : {};
  const violations: CheckContext["violations"] = [];
  return {
    root,
    appFiles,
    pkgFiles,
    allSrcFiles: [...appFiles, ...pkgFiles],
    rootTurbo,
    violations,
    fail(rule, detail) {
      violations.push({ rule, detail });
    },
  };
}
