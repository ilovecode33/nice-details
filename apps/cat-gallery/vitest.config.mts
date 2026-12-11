import { defineConfig, mergeConfig } from "vitest/config";
import base from "../../vitest.shared.mts";

/** Shared config plus the Cloudflare Worker unit specs under worker/. */
export default mergeConfig(
  base,
  defineConfig({
    test: {
      include: ["src/**/*.spec.{ts,tsx}", "src/**/*.test.{ts,tsx}", "worker/**/*.spec.ts"],
    },
  }),
);
