# @ilovecode33/app-updates

## 0.1.0

### Minor Changes

- fd1d325: Add `@ilovecode33/app-updates`: deployment version detection (`isNewerVersion`,
  `parseDeployedBuild`, `fetchDeployedBuild`), the one-click refresh contract
  (`updateNavigationUrl`, `clearUpdateMarker`), service-worker helpers (`registerServiceWorker`,
  `watchServiceWorkerUpdates`), the `useAppUpdate` React hook, and a shared `sw.js` that caches
  hashed assets, revalidates the HTML shell, and answers the update navigation with fresh markup.

  `okr-web` now consumes the package instead of keeping its own update hook and service worker: its
  `useAppUpdate.ts` and `public/sw.js` are gone, `main.tsx` registers the shared worker, and the
  build copies `sw.js` into the deploy output.
