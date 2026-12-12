import { fileURLToPath } from "node:url";
import { defineConfig, mergeConfig } from "vitest/config";
import base from "../../vitest.shared.mts";

/** Shared config plus the Cloudflare Worker unit specs under worker/. */
export default mergeConfig(
  base,
  defineConfig({
    // The MCP/OAuth libraries import `cloudflare:workers` internally;
    // inline them so the alias below (not Node's loader) resolves it.
    ssr: {
      noExternal: ["@cloudflare/workers-oauth-provider", "agents", "@modelcontextprotocol/server"],
    },
    resolve: {
      alias: [
        {
          find: "cloudflare:workers",
          replacement: fileURLToPath(
            new URL("./worker/cloudflare-workers.stub.ts", import.meta.url),
          ),
        },
      ],
    },
    test: {
      include: ["src/**/*.spec.{ts,tsx}", "src/**/*.test.{ts,tsx}", "worker/**/*.spec.ts"],
    },
  }),
);
