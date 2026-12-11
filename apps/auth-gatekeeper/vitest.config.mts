import { defineConfig, mergeConfig } from "vitest/config";
import base from "../../vitest.shared.mts";

/** Shared config plus this Worker's unit specs under src/. */
export default mergeConfig(
  base,
  defineConfig({
    test: {
      include: ["src/**/*.spec.{ts,tsx}", "src/**/*.test.{ts,tsx}"],
    },
  }),
);
