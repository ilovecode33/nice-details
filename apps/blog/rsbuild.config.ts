import { pluginReact } from '@rsbuild/plugin-react';
import { defineConfig } from '@rsbuild/core';
import { themeBootstrapScript } from '@ilovecode33/ui/theme';
import { resolveAppVersion } from '../../scripts/resolve-app-version';

const prNumber = process.env.PUBLIC_PR_NUMBER;
const version = resolveAppVersion(new URL('./package.json', import.meta.url));

export default defineConfig({
  plugins: [pluginReact()],
  source: {
    entry: {
      index: './src/main.tsx',
    },
    define: {
      'import.meta.env.PUBLIC_APP_VERSION': JSON.stringify(version),
      ...(prNumber
        ? { 'import.meta.env.PUBLIC_PR_NUMBER': JSON.stringify(prNumber) }
        : {}),
    },
  },
  tools: {
    rspack: {
      module: {
        rules: [
          // Article sources are Markdown; import them as strings for md-render.
          { test: /\.md$/, type: 'asset/source' },
        ],
      },
    },
  },
  html: {
    template: './src/index.html',
    title: 'ilovecode33 · blog',
    tags: [
      {
        tag: 'script',
        children: themeBootstrapScript(),
        head: true,
      },
    ],
  },
  server: {
    port: 3100,
    // Serve index.html for /about and any future client-side route.
    historyApiFallback: true,
  },
});
