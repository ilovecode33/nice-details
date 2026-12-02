import { fileURLToPath } from "node:url";
import { defineLibConfig } from "../../scripts/tsdown-lib.mjs";
import { blogPostsCatalogPlugin } from "../../scripts/vite-plugins.mjs";

const postsDir = fileURLToPath(new URL("./posts", import.meta.url));

export default defineLibConfig({
  plugins: [blogPostsCatalogPlugin(postsDir)],
});
