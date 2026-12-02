import { fileURLToPath } from "node:url";
import { defineConfig, mergeConfig } from "vitest/config";
import sharedConfig from "../../vitest.shared.mts";
import { blogPostsCatalogPlugin } from "../../scripts/vite-plugins.mjs";

const postsDir = fileURLToPath(new URL("./posts", import.meta.url));

export default mergeConfig(
  sharedConfig,
  defineConfig({
    plugins: [blogPostsCatalogPlugin(postsDir)],
  }),
);
