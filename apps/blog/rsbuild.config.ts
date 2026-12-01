import { pluginReact } from '@rsbuild/plugin-react';
import { defineConfig } from '@rsbuild/core';
import {
  createBootLoader,
  themeBootstrapScript,
} from '@ilovecode33/ui/theme';
import { resolveAppVersion } from '../../scripts/resolve-app-version';

const bootLoader = createBootLoader();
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
  html: {
    template: './src/index.html',
    title: 'ilovecode33 · blog',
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
    port: 3100,
    // Serve index.html for /about and any future client-side route.
    historyApiFallback: true,
  },
});
