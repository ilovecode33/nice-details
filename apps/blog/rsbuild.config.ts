import { pluginReact } from '@rsbuild/plugin-react';
import { defineConfig } from '@rsbuild/core';
import { readFileSync } from 'node:fs';

const prNumber = process.env.PUBLIC_PR_NUMBER;
const { version } = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
) as { version: string };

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
  },
  server: {
    port: 3100,
    // Serve index.html for /about and any future client-side route.
    historyApiFallback: true,
  },
});
