import { themeBootstrapScript } from "@ilovecode33/ui/theme";
import { defineAppConfig } from "../../scripts/bun-app-config";

export default defineAppConfig(({ env, resolveVersion }) => {
  const prNumber = env.PUBLIC_PR_NUMBER;
  const version = resolveVersion(new URL("./package.json", import.meta.url));

  return {
    entry: "./src/main.tsx",
    define: {
      "import.meta.env.PUBLIC_APP_VERSION": JSON.stringify(version),
      ...(prNumber ? { "import.meta.env.PUBLIC_PR_NUMBER": JSON.stringify(prNumber) } : {}),
    },
    loader: {
      // Article sources are Markdown; import them as raw strings for md-render.
      ".md": "text",
    },
    html: {
      template: "./src/index.html",
      title: "ilovecode33 · blog",
      tags: [{ tag: "script", children: themeBootstrapScript() }],
    },
    server: {
      port: 3100,
      // Serve index.html for /about and any future client-side route.
      historyApiFallback: true,
    },
  };
});
