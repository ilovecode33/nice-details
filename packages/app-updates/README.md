# @ilovecode33/app-updates

Detect a newer deployment, apply it in one click, and keep the app shell fresh with a service
worker. The package holds the framework-neutral update helpers, a React hook, and a ready-to-serve
`sw.js`.

## What's inside

- `isNewerVersion` / `isSemanticVersion` — strict `major.minor.patch` comparison.
- `parseDeployedBuild` / `fetchDeployedBuild` — read the deployed build from `<meta>` tags through a
  cache-busting request.
- `updateNavigationUrl` / `clearUpdateMarker` — the one-click refresh contract.
- `registerServiceWorker` / `requestServiceWorkerUpdate` / `watchServiceWorkerUpdates` — worker
  lifecycle helpers.
- `useAppUpdate` — checks on launch, on visibility change, and on an interval; never reloads unless
  the user asks.
- `sw.js` — the worker itself: cache-first hashed assets, a revalidating HTML shell, and the
  `__version_check` / `__refresh` markers.

## Usage

### 1. Expose the running build

The hook compares the running bundle with the deployed document, so the HTML must carry both ids:

```html
<meta name="app-version" content="1.4.0" />
<meta name="app-build" content="2026-11-29T12:00:00.000Z" />
```

Inject them at build time (see `apps/okr-web/vite.config.ts` for a Vite example) and pass the same
values to the hook:

```tsx
const appVersion = import.meta.env.PUBLIC_APP_VERSION ?? "0.0.0";
const appBuild = import.meta.env.PUBLIC_BUILD_TIME;
const update = useAppUpdate(appVersion, appBuild, {
  enabled: Boolean(import.meta.env.PROD),
});

update.updateReady; // show "Update now"
update.update(); // loads the new build
```

### 2. Serve the worker at the app root

The worker must be served from the app root to control the whole app. Copy it during the build:

```ts
// vite.config.ts
import { createRequire } from "node:module";
import { copyFilesPlugin } from "../../scripts/vite-plugins.mjs";

const require = createRequire(import.meta.url);
const serviceWorker = require.resolve("@ilovecode33/app-updates/sw.js");

export default defineConfig({
  plugins: [copyFilesPlugin([{ from: serviceWorker, to: "sw.js" }])],
});
```

For other bundlers, copy `node_modules/@ilovecode33/app-updates/sw.js` to `dist/sw.js`. The copied
file may be minified by the bundler; the contract lives in this README and in the package source.

### 3. Register it and clear the marker on boot

```tsx
// main.tsx
import { clearUpdateMarker, registerServiceWorker } from "@ilovecode33/app-updates";

clearUpdateMarker();
registerServiceWorker({ enabled: Boolean(import.meta.env.PROD) });
```

Registration waits for the `load` event and is skipped in development, where no worker is served.

## The update contract

| Marker / request                 | Behaviour                                                                                                                                                                                                                                          |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /?__version_check=<ts>`     | Bypasses the cache in both the page (`cache: 'no-store'`) and the worker, so an offline check fails instead of reporting cached markup as deployed.                                                                                                |
| Navigation to `/?__refresh=<ts>` | What **Update now** does instead of a reload. The worker answers with network markup and rewrites the cached shell **before the response settles**, so the first click already shows the new build. Offline, it falls back to the last good shell. |
| `clearUpdateMarker()`            | Strips `__refresh` on boot with `history.replaceState`, keeping other query parameters and the hash (a room or route link survives).                                                                                                               |
| Markup navigation                | Cached shell first, revalidated in the background.                                                                                                                                                                                                 |
| Hashed assets, icons, manifest   | Cache-first with a network fill.                                                                                                                                                                                                                   |
| Worker install                   | Precaches `/` and `/index.html` with `cache: 'reload'`, so the HTTP cache cannot seed a fresh worker cache with old markup.                                                                                                                        |

The worker cache is `app-updates-shell-v1`; activation deletes other `app-updates-*` caches. Bump
the `CACHE` constant in `sw.js` when the worker contract changes.

## API

| Export                                                  | Description                                                                                                         |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `isSemanticVersion(value)`                              | True for `major.minor.patch`.                                                                                       |
| `isNewerVersion(candidate, current)`                    | Numeric major/minor/patch comparison; unparsable values are never newer.                                            |
| `parseDeployedBuild(html)`                              | Reads `app-version` and `app-build` from HTML; throws without a valid version.                                      |
| `fetchDeployedBuild(options?)`                          | Fetches the page with `__version_check`; accepts `href`, `now`, and `fetchImpl`.                                    |
| `updateNavigationUrl(href, now?)`                       | Root URL with the `__refresh` marker, hash preserved.                                                               |
| `clearUpdateMarker(target?)`                            | Removes the marker from the address bar without a history entry.                                                    |
| `registerServiceWorker(options?)`                       | `{ url?, enabled? }`; registers after load, failures are non-fatal.                                                 |
| `requestServiceWorkerUpdate()`                          | Asks the registration to refetch the worker script.                                                                 |
| `watchServiceWorkerUpdates(onReady, container?)`        | Calls back when a worker is waiting or newly installed; returns a cleanup.                                          |
| `useAppUpdate(currentVersion, currentBuild?, options?)` | `{ updateReady, checking, latestVersion, checkFailed, update }`; options `enabled`, `checkIntervalMs`, `fetchImpl`. |
| `DEFAULT_CHECK_INTERVAL_MS`                             | 15 minutes between background checks.                                                                               |
| `isStandalone()` / `isIOSSafari()`                      | Detects installed standalone PWA windows and iOS Safari / iPadOS touch devices.                                     |
| `useInstallPrompt()`                                    | Tracks `beforeinstallprompt` and standalone state (`{ installed, canPrompt, ios, prompt }`).                        |
| `runWhenIdle(task, timeout?)`                           | Runs non-urgent work in `requestIdleCallback` (with `setTimeout` fallback) and returns a cancel function.           |
| `lazyWithPreload(loader, pick?)`                        | Wraps `React.lazy` with deduplicated `.preload()` and `.isLoaded()`, supporting named exports and retry on error.   |
| `scheduleIdlePreload(targets, options?)`                | Warms lazy components or loaders in bounded batches across idle slices; skips Save-Data / 2G links by default.      |
| `useIdlePreload(targets, options?)`                     | React hook wrapper around `scheduleIdlePreload` with automatic cleanup on unmount or `key` change.                  |
| `useViewportReveal(options?)`                           | `IntersectionObserver` hook (`{ ref, visible }`) for mounting below-the-fold lazy sections near the viewport.       |
| `shouldDeferIdlePreload()`                              | Returns `true` when `navigator.connection` signals Data Saver or `slow-2g` / `2g`.                                  |
| `formatBuildTime(value, locale)`                        | Formats an injected ISO build timestamp for display, returning `null` if missing or invalid.                        |

`react` is a peer dependency; the helpers and `sw.js` have no runtime dependencies.

## Development

```sh
bunx turbo run typecheck build test --filter=@ilovecode33/app-updates
bunx turbo run dev --filter=@ilovecode33/app-updates...
```
