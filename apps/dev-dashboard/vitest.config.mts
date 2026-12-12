import { defineConfig } from "vitest/config";
import base from "../../vitest.shared.mts";

/**
 * Shared config plus the Cloudflare Worker unit specs under worker/.
 * Coverage lives under `test` (where the shared config puts it) with an
 * explicit include: the shared list only counts src/**, but the Worker
 * entry and its typed helpers are first-class code here and must count too.
 */
export default defineConfig({
  ...base,
  test: {
    ...base.test,
    include: ["src/**/*.spec.{ts,tsx}", "src/**/*.test.{ts,tsx}", "worker/**/*.spec.ts"],
    coverage: {
      ...base.test.coverage,
      all: true,
      include: ["src/**/*.{ts,tsx}", "worker/**/*.ts"],
      exclude: [
        "**/*.spec.*",
        "**/*.test.*",
        "**/*.d.ts",
        "src/**/__snapshots__/**",
        "src/**/test-utils/**",
      ],
    },
  },
});
