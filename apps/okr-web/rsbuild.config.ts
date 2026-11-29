import { createRequire } from 'node:module';
import { pluginReact } from '@rsbuild/plugin-react';
import { defineConfig } from '@rsbuild/core';
import { SURFACES } from '@ilovecode33/ui-tokens';
import { resolveAppVersion } from '../../scripts/resolve-app-version';

const require = createRequire(import.meta.url);
// The shared worker ships with the app-updates package; serve it at the root.
const serviceWorker = require.resolve('@ilovecode33/app-updates/sw.js');
const syncUrl = process.env.PUBLIC_SYNC_URL;
const buildTime = new Date().toISOString();
const version = resolveAppVersion(new URL('./package.json', import.meta.url));

// Runs before first paint so a standalone window opens with the saved theme's
// background instead of a white status bar. The colors come from the tokens.
const themeChromeScript = `(function(){try{
  var saved=localStorage.getItem('gallery.theme')||'system';
  var dark=saved==='dark'||(saved!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);
  var bg=dark?${JSON.stringify(SURFACES.dark.bg)}:${JSON.stringify(SURFACES.light.bg)};
  var meta=document.querySelector('meta[name="theme-color"]');
  if(meta)meta.setAttribute('content',bg);
  var status=document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
  if(status)status.setAttribute('content',dark?'black-translucent':'default');
  document.documentElement.style.backgroundColor=bg;
}catch(e){}})();`;

export default defineConfig({
  plugins: [pluginReact()],
  source: {
    entry: {
      index: './src/main.tsx',
    },
    define: {
      'import.meta.env.PUBLIC_APP_VERSION': JSON.stringify(version),
      'import.meta.env.PUBLIC_BUILD_TIME': JSON.stringify(buildTime),
      // Local or alternate realtime Worker during development.
      ...(syncUrl
        ? { 'import.meta.env.PUBLIC_SYNC_URL': JSON.stringify(syncUrl) }
        : {}),
    },
  },
  html: {
    template: './src/index.html',
    title: 'My OKRs',
    tags: [
      {
        tag: 'meta',
        attrs: { name: 'app-version', content: version },
        head: true,
      },
      {
        tag: 'meta',
        attrs: { name: 'app-build', content: buildTime },
        head: true,
      },
      {
        tag: 'meta',
        attrs: { name: 'theme-color', content: SURFACES.light.bg },
        head: true,
      },
      {
        tag: 'meta',
        attrs: {
          name: 'apple-mobile-web-app-status-bar-style',
          content: 'default',
        },
        head: true,
      },
      {
        tag: 'script',
        children: themeChromeScript,
        head: true,
      },
    ],
  },
  output: {
    copy: [{ from: serviceWorker }],
  },
  // Long-lived vendors live in their own content-hashed chunks. A release that
  // only changes app code or copy then re-downloads `index` (~33 kB gz) instead
  // of the whole eager bundle (~52 kB gz). `lib-react` is split by default.
  // Workspace libraries resolve to `packages/*/dist`; the `node_modules`
  // alternates keep the groups working if they are ever installed instead.
  performance: {
    chunkSplit: {
      strategy: 'split-by-experience',
      forceSplitting: {
        'lib-zod': /node_modules[\\/]zod[\\/]/,
        'lib-icons': /node_modules[\\/]lucide-react[\\/]/,
        'lib-ui':
          /(packages[\\/]ui|node_modules[\\/]@ilovecode33[\\/]ui)[\\/]dist[\\/]/,
        'lib-domain':
          /(packages[\\/](okr-shared|persistence|app-updates)|node_modules[\\/]@ilovecode33[\\/](okr-shared|persistence|app-updates))[\\/]dist[\\/]/,
      },
    },
  },
  resolve: {
    aliasStrategy: 'prefer-alias',
  },
  server: {
    port: 3201,
  },
});
