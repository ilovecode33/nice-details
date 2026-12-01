import { defineAppConfig } from "../../scripts/bun-app-config";

export default defineAppConfig({
  entry: "./src/index.ts",
  html: {
    template: "./src/index.html",
    title: "nice-details · WYSIWYG Editor",
  },
  server: {
    port: 3000,
  },
});
