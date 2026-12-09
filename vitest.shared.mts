import { existsSync, readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { markdownRawPlugin } from "./scripts/vite-plugins.mjs";

const domSetupFile = fileURLToPath(new URL("./scripts/vitest-setup.ts", import.meta.url));
const nodeSetupFile = fileURLToPath(new URL("./scripts/vitest-setup-node.ts", import.meta.url));
const envFlagIndex = process.argv.indexOf("--environment");
const isNodeEnv = envFlagIndex !== -1 && process.argv[envFlagIndex + 1]?.toLowerCase() === "node";
const underTurbo = Boolean(process.env.TURBO_HASH);
const turboMaxWorkers = Math.max(2, Math.min(4, Math.floor(availableParallelism() / 3)));

function readWorkspacePackage(): {
  name?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
} {
  const pkgPath = join(process.cwd(), "package.json");
  if (!existsSync(pkgPath)) return {};
  try {
    return JSON.parse(readFileSync(pkgPath, "utf8")) as {
      name?: string;
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
  } catch {
    return {};
  }
}

const pkg = readWorkspacePackage();
const needsIndexedDb =
  pkg.name === "@ilovecode33/persistence" ||
  Boolean(pkg.dependencies?.["@ilovecode33/persistence"]) ||
  Boolean(pkg.devDependencies?.["fake-indexeddb"]);

const baseSetupFile = isNodeEnv ? nodeSetupFile : domSetupFile;
const setupFiles = needsIndexedDb ? ["fake-indexeddb/auto", baseSetupFile] : [baseSetupFile];

export default defineConfig({
  root: process.cwd(),
  plugins: [markdownRawPlugin()],
  test: {
    // Reuse forked workers across test files in stateless packages (avoids re-booting
    // Node + happy-dom + V8 coverage per file). Workspaces using IndexedDB and app-level
    // module caches keep full file isolation to prevent cross-file cache leaks.
    pool: "forks",
    isolate: needsIndexedDb,
    maxWorkers: underTurbo ? turboMaxWorkers : undefined,
    environment: "happy-dom",
    setupFiles,
    include: ["src/**/*.spec.{ts,tsx}", "src/**/*.test.{ts,tsx}"],
    css: {
      modules: {
        classNameStrategy: "non-scoped",
      },
    },
    coverage: {
      provider: "v8",
      reporter: ["lcov", "text-summary"],
      reportsDirectory: "coverage",
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        "src/**/*.spec.*",
        "src/**/*.test.*",
        "src/**/*.d.ts",
        "src/**/__snapshots__/**",
        "src/**/test-utils/**",
      ],
    },
  },
});
