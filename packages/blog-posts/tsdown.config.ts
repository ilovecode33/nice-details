import { defineLibConfig } from "../../scripts/tsdown-lib.mjs";
import { markdownRawPlugin } from "../../scripts/vite-plugins.mjs";

export default defineLibConfig({ plugins: [markdownRawPlugin()] });
