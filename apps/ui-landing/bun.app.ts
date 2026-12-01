import { themeBootstrapScript } from "@ilovecode33/ui/theme";
import { defineAppConfig } from "../../scripts/bun-app-config";

export default defineAppConfig({
  entry: "./src/main.tsx",
  html: {
    template: "./src/index.html",
    title: "@ilovecode33/ui · component gallery",
    tags: [{ tag: "script", children: themeBootstrapScript() }],
  },
  server: {
    port: 3200,
    // Serve index.html for /reference/* routes on dev and preview servers.
    historyApiFallback: true,
  },
});
