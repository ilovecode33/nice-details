import { SURFACES } from "@ilovecode33/ui-tokens";
import { themeBootstrapScript } from "@ilovecode33/ui/theme";
import { defineAppConfig } from "../../scripts/bun-app-config";

export default defineAppConfig(({ env, resolve, resolveVersion }) => {
  // The shared worker ships with the app-updates package; serve it at the root.
  const serviceWorker = resolve("@ilovecode33/app-updates/sw.js");
  const syncUrl = env.PUBLIC_SYNC_URL;
  const buildTime = new Date().toISOString();
  const version = resolveVersion(new URL("./package.json", import.meta.url));

  return {
    entry: "./src/main.tsx",
    define: {
      "import.meta.env.PUBLIC_APP_VERSION": JSON.stringify(version),
      "import.meta.env.PUBLIC_BUILD_TIME": JSON.stringify(buildTime),
      // Local or alternate realtime Worker during development.
      ...(syncUrl ? { "import.meta.env.PUBLIC_SYNC_URL": JSON.stringify(syncUrl) } : {}),
    },
    html: {
      template: "./src/index.html",
      title: "My OKRs",
      tags: [
        { tag: "meta", attrs: { name: "app-version", content: version } },
        { tag: "meta", attrs: { name: "app-build", content: buildTime } },
        { tag: "meta", attrs: { name: "theme-color", content: SURFACES.light.bg } },
        {
          tag: "meta",
          attrs: { name: "apple-mobile-web-app-status-bar-style", content: "default" },
        },
        { tag: "script", children: themeBootstrapScript() },
      ],
    },
    copy: [{ from: serviceWorker }],
    server: {
      port: 3201,
    },
  };
});
