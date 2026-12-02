import { defineConfig } from "tsdown";

/**
 * Shared bundleless library configuration for `@ilovecode33/*` packages.
 * Preserves per-module files and paired CSS Module imports so apps tree-shake
 * and bundle styles on demand, while keeping `dist/` in place across rebuilds.
 *
 * @param {{ css?: boolean; copy?: string[]; plugins?: unknown[] }} [options]
 */
export function defineLibConfig(options = {}) {
  return defineConfig({
    entry: [
      "src/**/*.ts",
      "src/**/*.tsx",
      "!src/**/*.spec.*",
      "!src/**/*.test.*",
      "!src/**/*.d.ts",
      "!src/**/test-utils/**",
    ],
    unbundle: true,
    format: ["esm"],
    fixedExtension: false,
    dts: { tsgo: false },
    deps: {
      onlyBundle: false,
      neverBundle: ["react", "react-dom", /^@types\//],
    },
    clean: false,
    ...(options.css ? { css: { splitting: true, inject: true } } : {}),
    ...(options.copy ? { copy: options.copy } : {}),
    ...(options.plugins ? { plugins: options.plugins } : {}),
  });
}
