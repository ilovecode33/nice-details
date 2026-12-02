import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const setupFile = fileURLToPath(new URL("./scripts/vitest-setup.ts", import.meta.url));

export default defineConfig({
  root: process.cwd(),
  test: {
    environment: "happy-dom",
    setupFiles: [setupFile],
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
