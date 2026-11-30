import { pluginReact } from '@rsbuild/plugin-react';
import { defineConfig } from '@rsbuild/core';
import { themeBootstrapScript } from '@ilovecode33/ui/theme';

export default defineConfig({
  plugins: [pluginReact()],
  source: {
    entry: {
      index: './src/main.tsx',
    },
  },
  html: {
    template: './src/index.html',
    title: '@ilovecode33/ui · component gallery',
    tags: [
      {
        tag: 'script',
        children: themeBootstrapScript(),
        head: true,
      },
    ],
  },
  server: {
    port: 3200,
    // Serve index.html for /reference/* routes on dev and preview servers.
    historyApiFallback: true,
  },
});
