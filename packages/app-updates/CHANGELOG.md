# @ilovecode33/app-updates

## 0.3.0

### Minor Changes

- 49009eb: Add lazy-loading and idle-preload helpers (`lazyWithPreload`, `scheduleIdlePreload`,
  `useIdlePreload`, `useViewportReveal`, `shouldDeferIdlePreload`) to `@ilovecode33/app-updates` and
  adopt them in `ui-landing` and `okr-web`.

  Add themed `Calendar` and `DatePicker` components (desktop anchored popover and mobile bottom
  `Sheet`), replace all native date inputs in `okr-web`, upgrade `NumberField` to `-` / input / `+`
  stepper controls, align `Checkbox` with the frosted accent recipe, move `Toast` to the
  top/top-right viewport edge, tighten compact `Button`, support multi-error lists in `FormField`,
  highlight the entire `SearchBar` on focus, fix `AlertDialog` destructive button emphasis, add
  clear disabled styling on `Segmented`, and standardize dropdown/navigation icons on
  `lucide-react`.

  Optimize local and CI execution with narrower Turbo `build` inputs, a cached parallel `generate`
  task for `ui-landing`, pure-Node Vitest environments for non-DOM workspaces, scoped Playwright
  E2E, cached Playwright Chromium and Lighthouse CLIs, and affected-app gating for E2E and preview
  workflows (`07-caching-and-remote-cache.md`).

## 0.2.0

### Minor Changes

- ec96f65: Extract reusable PWA, browser-export, schema/state-machine layers, and views from
  `okr-web`:

  - Move `pwa`, `useInstallPrompt`, `runWhenIdle`, and `buildInfo` helpers into
    `@ilovecode33/app-updates`.
  - Extract zero-dependency `createZip` and `downloadBlob` utilities into
    `@ilovecode33/browser-export`.
  - Share zero-dependency WebSocket room types and bounds via `@ilovecode33/okr-shared/protocol` for
    both `@ilovecode33/okr-realtime` and browser clients.
  - Centralize sync/storage schemas, onboarding validation, and the
    `@ilovecode33/state-machine`-backed `okrStoreMachine/` folder in `@ilovecode33/okr-shared`, and
    split `merge` into focused files under `src/merge/`.
  - Organize `apps/okr-web` adapters into minimal modules under `src/storage/` and
    `src/sync/realtime/`, split `i18n/`, add `useOkrStore`, and extract `DashboardView`, `OkrsView`,
    and `SettingsView` with colocated CSS Modules and specs.

## 0.1.4

### Patch Changes

- 415a58c: Migrate workspace tooling to Vite 8, tsdown, Vitest, Oxlint, and Oxfmt, scope Turborepo
  cache env/inputs per app, and document infrastructure and caching standards in
  `packages/ai-rules`.

## 0.1.3

### Patch Changes

- 7552da2: Replace Rslib and Rsbuild with Bun (`scripts/bun-build-lib.ts` and
  `scripts/bun-build-app.ts`) across every library and frontend app, consolidate CI workflows
  (`verify` + `e2e` in `ci.yml`), add an external dependency update rule in `packages/ai-rules`, and
  update open-source notices and repository docs accordingly.

## 0.1.2

### Patch Changes

- 450e723: Format every workspace with `bun fmt` instead of Prettier: `bunfig.toml` holds the
  formatter settings (100 columns, wrapped prose), `.prettierignore` lists generated files,
  `bun run format` / `check:format` replace `format:md`, and `check:md` runs the format check plus
  markdownlint. No runtime behavior changes; each workspace is bumped because its sources were
  reformatted.

## 0.1.1

### Patch Changes

- a39be68: Fix installed apps staying on an old build — including iOS Home Screen apps that kept
  offering an update they could never apply. The shared worker read caches through `caches.match()`,
  which walks every cache on the origin in creation order, so the shell left behind by a previous
  worker (the old `okr-web-v2` / `okr-web-v3` cache names) shadowed the freshly written copy
  forever, even after the new worker had taken over. All reads now go through the worker's own cache
  handle, so a cold open after the upgrade serves the new build and an in-app update lands on the
  first click.

  `okr-web` also serves `/sw.js` with `Cache-Control: no-store` and `CDN-Cache-Control: no-store` so
  no edge or browser cache can answer a worker update check with an old script.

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
