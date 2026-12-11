import { fileURLToPath } from "node:url";
import { defineConfig, mergeConfig } from "vitest/config";
import base from "../../vitest.shared.mts";

/** Shared config plus this Worker's unit specs under src/. */
export default mergeConfig(
  base,
  defineConfig({
    resolve: {
      alias: [
        {
          find: "cloudflare:workers",
          replacement: fileURLToPath(
            new URL("./src/worker/cloudflare-workers.stub.ts", import.meta.url),
          ),
        },
      ],
    },
    test: {
      include: ["src/**/*.spec.{ts,tsx}", "src/**/*.test.{ts,tsx}"],
    },
  }),
);
