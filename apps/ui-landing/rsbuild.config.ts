import { pluginReact } from '@rsbuild/plugin-react';
import { defineConfig } from '@rsbuild/core';
import {
  createBootLoader,
  themeBootstrapScript,
} from '@ilovecode33/ui/theme';

const bootLoader = createBootLoader();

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
      {
        tag: 'style',
        children: bootLoader.style,
        head: true,
      },
      {
        tag: 'div',
        attrs: bootLoader.attrs,
        children: bootLoader.children,
      },
    ],
  },
  server: {
    port: 3200,
    // Serve index.html for /reference/* routes on dev and preview servers.
    historyApiFallback: true,
  },
});
