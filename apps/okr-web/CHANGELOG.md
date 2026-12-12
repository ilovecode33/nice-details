# Changelog

## 0.14.9

### Patch Changes

- Updated dependencies [aef6e1b]
  - @ilovecode33/ui@0.17.0
  - @ilovecode33/ui-tokens@0.17.0
  - @ilovecode33/ui-types@0.17.0

## 0.14.8

### Patch Changes

- cc66ed5: Unify Cloudflare deploys on a single API token: the Worker workflows (`deploy-blog-api`,
  `deploy-okr-realtime`, `deploy-cat-gallery`) now use the `CLOUDFLARE_API_TOKEN` repository secret
  instead of a separate `CLOUDFLARE_WORKERS_API_TOKEN`, matching the Pages workflows. The token
  carries the union of scopes (Pages, Workers Scripts, Durable Objects, D1, and R2 edit); the old
  secret can be deleted once this lands.

## 0.14.7

### Patch Changes

- 697b435: Split the three largest `okr-web` files per the minimum-granularity rule: `SettingsView`
  (375 lines) now delegates its home subpage to a new `SettingsHome` component (including the
  update-status formatter), `App`'s thirteen action handlers moved verbatim into a `useAppHandlers`
  hook, and the store's query-key/payload/prefetch helpers moved to `okrStoreCache`. Behaviour
  unchanged.
- Updated dependencies [342f3c5]
- Updated dependencies [d61dfc5]
- Updated dependencies [9578299]
  - @ilovecode33/ui-tokens@0.16.2
  - @ilovecode33/ui@0.16.2
  - @ilovecode33/okr-shared@1.5.1
  - @ilovecode33/ui-types@0.16.2

## 0.14.6

### Patch Changes

- Updated dependencies [05b35cc]
  - @ilovecode33/ui@0.16.1
  - @ilovecode33/ui-tokens@0.16.1
  - @ilovecode33/ui-types@0.16.1

## 0.14.5

### Patch Changes

- 6089794: Merge `Stepper` into `NumberField` (adding `onValueChange` to `NumberField`, migrating
  `okr-web` and `ui-landing`, and removing `Stepper`), group the Reference component directory by
  `T0`/`T1`/`T2` tiers, and surface extensible status badges (marking 11 components as Experimental
  🧪) in both Reference titles/sidebar and Roadmap.
- Updated dependencies [297505b]
- Updated dependencies [6089794]
- Updated dependencies [6684a0a]
  - @ilovecode33/ui@0.16.0
  - @ilovecode33/ui-tokens@0.16.0
  - @ilovecode33/ui-types@0.16.0

## 0.14.4

### Patch Changes

- Updated dependencies [e20fa31]
  - @ilovecode33/ui@0.15.2
  - @ilovecode33/ui-tokens@0.15.2
  - @ilovecode33/ui-types@0.15.2

## 0.14.3

### Patch Changes

- Updated dependencies [2b4566c]
  - @ilovecode33/ui@0.15.1
  - @ilovecode33/ui-tokens@0.15.1
  - @ilovecode33/ui-types@0.15.1

## 0.14.2

### Patch Changes

- 184cdc8: Add `public/static/404.html` (with `Cache-Control: no-store`) and remove
  `/* /index.html 200` `_redirects` on Cloudflare Pages apps so missing `/static/*` chunks return
  `404` instead of poisoning `immutable` edge and browser caches with `200 text/html` SPA fallbacks.

## 0.14.1

### Patch Changes

- f38ce9b: Add `@ilovecode33/logger` (structured logger with plugin registry) and
  `@ilovecode33/telemetry` (logger plugin with PostHog HTTP/beacon transport, sensitive-key
  redaction, persistent cookie-free UV distinct IDs, SPA `$pageview` PV tracker, React 19 root error
  handlers, and `local`/`staging`/`production` environment resolution that disables reporting
  locally), and wire error monitoring + PV/UV tracking into `okr-web`, `ui-landing`, and `blog` with
  `staging` (PR preview) and `production` deploy environment tags.
- f38ce9b: Add the `DateRangePicker` component (`@ilovecode33/ui` + `@ilovecode33/ui-types`)
  supporting two-click calendar range selection with hover preview, caller-supplied quick-range
  presets (such as 1 week, 1 month, 2 months, and 3 months), mobile bottom `Sheet` presentation, and
  range band highlighting in `Calendar`, plus memoized `Intl.DateTimeFormat` instances for instant
  opening.

  Portal `Toast`, `Sheet`, `AlertDialog`, `ActionSheet`, and `PhotoViewer` directly to
  `document.body` so ancestor `backdrop-filter` or `transform` containers (such as `Card` in the T0
  showcase) never trap their `position: fixed` viewport positioning.

  Add built-in auto-dismiss (`duration`, defaulting to `3000ms` when `onDismiss` is provided; `0` to
  disable) to `Toast` and tighten `DEFAULT_TOAST_DURATION_MS` from `4000ms` to `3000ms` so
  standalone toasts dismiss automatically instead of lingering indefinitely.

  Add a spring-animated sliding selection indicator and dot scale transition to `RadioGroup` (with
  `:active` tactile feedback, `:focus-visible` ring, and `prefers-reduced-motion` support), and add
  open/close scale-and-fade transitions to `Select`.

- Updated dependencies [f38ce9b]
- Updated dependencies [f38ce9b]
  - @ilovecode33/logger@0.2.0
  - @ilovecode33/telemetry@0.2.0
  - @ilovecode33/ui-types@0.15.0
  - @ilovecode33/ui@0.15.0
  - @ilovecode33/ui-tokens@0.15.0

## 0.14.0

### Minor Changes

- 49009eb: Add the `Breadcrumb` component (`@ilovecode33/ui` + `@ilovecode33/ui-types`) with
  accessible hierarchical trail semantics, standalone type-checked examples, live preview, and
  Component details showcase.

  Establish a unified routing and contextual back-navigation convention across frontend apps
  (`04-routing-and-navigation.md`), replacing scattered route flags with a single route model,
  history-aware contextual Back buttons with canonical parent fallback, and `Breadcrumb` trails in
  both `ui-landing` and `okr-web`.

- 49009eb: Add the Journal-OKR-AI feedback loop (multi-mode AI prompts with linked journal context
  and OKR backlinks), KR check-in history with pace indicators and trend sparklines, Quarter Review
  & Rollover, selective Smart Import with toast Undo, 20-version local snapshot history, Global
  Quick Search, and Playwright E2E coverage for `okr-web`.
- 49009eb: Add a personalized accent color builder to `AccentSwitcher`. Selecting the personalized
  option opens a guided four-question modal (`PersonalizedAccentSheet`) that generates a WCAG AA
  contrast-safe light and dark accent palette with live preview and confirmation, and prompts to
  either use the saved personalized color or regenerate a new one on subsequent opens.

  Also extract the reusable `Watermark` component into `@ilovecode33/ui` (adopted by `okr-web`'s
  `TestEnvBanner` and showcased in `ui-landing`) and remove the trailing period after version
  strings in `okr-web` Settings.

- 4f56481: Include objective and key result IDs plus JSON schema instructions in the Copy for AI
  prompt, and add text-based Smart Import with a change preview and second confirmation step
  supporting creating, updating, and deleting objectives and key results.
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

### Patch Changes

- 4f56481: Animate mobile modal bottom sheets (`Sheet`, `ActionSheet`, and `AlertDialog`) sliding
  down smoothly when dismissed, and keep `okr-web` modal overlays mounted through their exit
  transition.
- 49009eb: Add subtle fade/lift route transitions between pages and subpages, reserve scrollbar
  gutter space, and reset scroll on navigation to eliminate page shift.
- Updated dependencies [49009eb]
- Updated dependencies [4f56481]
- Updated dependencies [4f56481]
- Updated dependencies [49009eb]
- Updated dependencies [49009eb]
- Updated dependencies [4f56481]
- Updated dependencies [49009eb]
- Updated dependencies [49009eb]
  - @ilovecode33/ui-types@0.14.0
  - @ilovecode33/ui@0.14.0
  - @ilovecode33/okr-shared@1.5.0
  - @ilovecode33/ui-tokens@0.14.0
  - @ilovecode33/app-updates@0.3.0

## 0.13.0

### Minor Changes

- 4abdf69: Add a Journal module and route to `okr-web` backed by `@ilovecode33/editor-core/react`
  (`@lexical/react`) with a plugin-based atomic `DecoratorNode` inline OKR (Objective / Key Result)
  reference mechanism, feature-switchable editor controls, ISO year-week badges, quarter period
  filtering, schema-versioned `JournalEntry` persistence and sync in `@ilovecode33/okr-shared`, SWR
  query prefetching, and a dev/PR test environment overlay.

### Patch Changes

- Updated dependencies [4abdf69]
  - @ilovecode33/editor-core@0.2.0
  - @ilovecode33/okr-shared@1.4.0
  - @ilovecode33/query@0.2.0

## 0.12.0

### Minor Changes

- 2dba065: Add an AI-ready prompt formatter (`formatActiveOkrsPrompt`) and a Dashboard action
  (`Copy for AI`) so users can copy all currently active-period objectives and key results to the
  clipboard for LLM optimization suggestions.

### Patch Changes

- Updated dependencies [2dba065]
  - @ilovecode33/okr-shared@1.3.0

## 0.11.6

### Patch Changes

- 34ff8ed: Portal `Select` menus to `document.body` at `--z-portal` with live viewport anchoring so
  dropdowns inside `Card` or other `backdrop-filter`/clipped containers are never covered by sibling
  cards or floating navigation bars, remove the per-card CSS workarounds in `blog` and `okr-web`,
  and document the universal rule in `@ilovecode33/ai-rules`.
- Updated dependencies [34ff8ed]
  - @ilovecode33/ui@0.13.5
  - @ilovecode33/ui-tokens@0.13.5
  - @ilovecode33/ui-types@0.13.5

## 0.11.5

### Patch Changes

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

- Updated dependencies [ec96f65]
- Updated dependencies [ec96f65]
  - @ilovecode33/editor-core@0.1.8
  - @ilovecode33/ui@0.13.4
  - @ilovecode33/ui-tokens@0.13.4
  - @ilovecode33/app-updates@0.2.0
  - @ilovecode33/browser-export@0.2.0
  - @ilovecode33/okr-shared@1.2.0
  - @ilovecode33/ui-types@0.13.4

## 0.11.4

### Patch Changes

- 415a58c: Migrate workspace tooling to Vite 8, tsdown, Vitest, Oxlint, and Oxfmt, scope Turborepo
  cache env/inputs per app, and document infrastructure and caching standards in
  `packages/ai-rules`.
- Updated dependencies [415a58c]
  - @ilovecode33/app-updates@0.1.4
  - @ilovecode33/editor-core@0.1.7
  - @ilovecode33/okr-shared@1.1.3
  - @ilovecode33/persistence@0.2.4
  - @ilovecode33/ui@0.13.3
  - @ilovecode33/ui-tokens@0.13.3
  - @ilovecode33/ui-types@0.13.3

## 0.11.3

### Patch Changes

- dfaa0df: Restore Rsbuild and Rslib builds to fix runtime failures on the deployed OKR list view.

## 0.11.2

### Patch Changes

- 7552da2: Replace Rslib and Rsbuild with Bun (`scripts/bun-build-lib.ts` and
  `scripts/bun-build-app.ts`) across every library and frontend app, consolidate CI workflows
  (`verify` + `e2e` in `ci.yml`), add an external dependency update rule in `packages/ai-rules`, and
  update open-source notices and repository docs accordingly.
- Updated dependencies [7552da2]
  - @ilovecode33/app-updates@0.1.3
  - @ilovecode33/editor-core@0.1.6
  - @ilovecode33/okr-shared@1.1.2
  - @ilovecode33/persistence@0.2.3
  - @ilovecode33/ui@0.13.2
  - @ilovecode33/ui-tokens@0.13.2
  - @ilovecode33/ui-types@0.13.2

## 0.11.1

### Patch Changes

- 450e723: Format every workspace with `bun fmt` instead of Prettier: `bunfig.toml` holds the
  formatter settings (100 columns, wrapped prose), `.prettierignore` lists generated files,
  `bun run format` / `check:format` replace `format:md`, and `check:md` runs the format check plus
  markdownlint. No runtime behavior changes; each workspace is bumped because its sources were
  reformatted.
- Updated dependencies [450e723]
  - @ilovecode33/app-updates@0.1.2
  - @ilovecode33/editor-core@0.1.5
  - @ilovecode33/okr-shared@1.1.1
  - @ilovecode33/persistence@0.2.2
  - @ilovecode33/ui@0.13.1
  - @ilovecode33/ui-tokens@0.13.1
  - @ilovecode33/ui-types@0.13.1

## 0.11.0

### Minor Changes

- 77950a6: Add **Settings → Backup → Export backup**: downloads one zip with everything the app
  stores on this device — `okr.json` (objectives and key results), `preferences.json` (period/sort
  view, language, theme, accent), `sync.json` (sync room and device name), `onboarding.json`
  (privacy consent) and a `manifest.json` with the format version, export time and app version. A
  toast confirms the download.

  The archive is a plain store-only zip written in the app (no new dependency) and named
  `okr-backup-YYYYMMDD-HHmm.zip` in UTC. It contains the sync room key, so the row warns to keep the
  file private; import is intentionally not part of this change. The privacy policy and help page
  describe the export in all three locales.

  `@ilovecode33/ui` also exports `ACCENT_STORAGE_KEY` next to the existing `THEME_STORAGE_KEY`, so a
  host can read the stored accent without hardcoding the key.

### Patch Changes

- Updated dependencies [77950a6]
  - @ilovecode33/ui@0.13.0
  - @ilovecode33/ui-tokens@0.13.0
  - @ilovecode33/ui-types@0.13.0

## 0.10.10

### Patch Changes

- 950d9a0: Share the pre-paint theme bootstrap so a dark page never flashes the light base.
  `@ilovecode33/ui` gains a React-free `./theme` subpath with `themeBootstrapScript()` — an inline
  head script that sets `data-theme`, the page background, `theme-color`, and the iOS standalone
  status-bar style before the first stylesheet renders — plus `applyThemeChrome()` and
  `useThemeChrome()` for later switches, and `THEME_STORAGE_KEY` as the single storage key.

  okr-web previously only set an inline background and never `data-theme`, so the token palette
  stayed light until React mounted (the white flash); blog and ui-landing each carried their own
  copy of the theme script. All three apps now inject the shared script from their Rsbuild config,
  and the per-app copies are gone.

- Updated dependencies [950d9a0]
  - @ilovecode33/ui@0.12.0
  - @ilovecode33/ui-tokens@0.12.0
  - @ilovecode33/ui-types@0.12.0

## 0.10.9

### Patch Changes

- f34f5a5: Compress the Settings page into one hairline-separated list per card, mirroring the
  blog's About page: appearance, accent, and language share a single Preferences card, the three
  document links collapse into one Documents card with row actions, and Install/About use
  label-and-control rows instead of stacked fields. Rows get even vertical padding around their
  hairline (12 px block gap, 8 px row padding), and row actions cancel the button's inline padding
  so their labels line up with the values and selects above. The page is ~32 % shorter on a phone
  (1652 px → 1126 px) and ~35 % shorter on desktop; the removed row hints were unused copy, so their
  keys are gone in all locales.

## 0.10.8

### Patch Changes

- 20d5011: Grab the dock's pill from anywhere. A press anywhere on the floating navigation bar now
  positions the pill at the nearest slot under the finger before the same gesture continues as a
  drag, so moving the selection no longer needs a click first or a drag that starts on the active
  pill.

  `useSegmentPillDrag` gains `gestureOwner: 'internal' | 'external'` (default `internal`, so
  `Segmented` keeps its pill-only drag) and exposes `gesture.start/move/end`. `FloatingBar` accepts
  `axis`, `touchAction`, and `onGesture`, so the bar owns the single gesture while the pill rides
  it. The collapse toggle stops its press from reaching the drag surface, and `GestureSnapshot` now
  reports `pointerType` and `cancelled`.

- Updated dependencies [20d5011]
  - @ilovecode33/ui@0.11.0
  - @ilovecode33/ui-tokens@0.11.0
  - @ilovecode33/ui-types@0.11.0

## 0.10.7

### Patch Changes

- 478af18: Give the progress bar the translucent glass material. The track keeps the themed
  `--track` fill but gains the glass hairline highlight and backdrop blur, and the fill uses the
  heavier accent glass (`--seg-thumb-solid`, the same recipe as the Switch's on state) with an inset
  highlight and a soft halo, so the bar reads as one glass capsule instead of two opaque rectangles.
  Without `backdrop-filter` support the fill falls back to the plain accent. The public
  `data-ui="progress-track"` slot uses the same recipe, so in-app inline progress bars match the
  shared component.
- Updated dependencies [478af18]
  - @ilovecode33/ui@0.10.0
  - @ilovecode33/ui-tokens@0.10.0
  - @ilovecode33/ui-types@0.10.0

## 0.10.6

### Patch Changes

- 61bbb75: Make the floating navigation bar deform like a `Deformable` surface, driven by the same
  drag that slides its pill. `useSegmentPillDrag` gains `deformTarget: 'pill' | 'surface'` (default
  `'pill'`, so `Segmented` keeps its pill-owned deformation): with `'surface'` the dock's
  `useDeform` style — lean, stretch/squash, press bloom — is applied to the outer `FloatingBar`
  surface through `surfaceStyle` and `glowPulse`, and the pill only slides. A press anywhere on the
  bar now starts the deformation (like the sync chip next to it), the pill drag still only starts on
  the selected item, the bar's translate is subtracted from the pill's inner shift so the pill
  tracks the finger, and the surface uses `touch-action: pan-y` and carries a transform only while
  dragging.
- Updated dependencies [61bbb75]
  - @ilovecode33/ui@0.9.0
  - @ilovecode33/ui-tokens@0.9.0
  - @ilovecode33/ui-types@0.9.0

## 0.10.5

### Patch Changes

- 30f6c45: Move the privacy policy, help page, and open-source thanks out of the app copy: each
  localized document is now its own lazy chunk (`src/documents/<locale>/<document>.ts`) loaded by
  `useDocument`, with a loading state, a retry when the chunk cannot be fetched, and idle-time
  prefetching for the active language so the pages still open offline.

  `index` drops from ~33 kB to ~23 kB gz and the eager total from ~161 kB to ~149 kB, so an update
  that only changes app code or short copy re-downloads about half of what it did before the chunk
  work; opening a document fetches only that document in the current language (~1–2 kB gz).

## 0.10.4

### Patch Changes

- 33feea5: Split long-lived dependencies into their own content-hashed chunks (`lib-zod`, `lib-ui`,
  `lib-domain`, `lib-icons`; `lib-react` was already split), so an update re-downloads only the app
  chunk (~33 kB gz) instead of the whole eager bundle (~52 kB gz). First load grows by ~5 kB gz
  because of the extra chunk boundaries, and unchanged vendor chunks stay in the service-worker
  cache across releases.

## 0.10.3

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

- Updated dependencies [a39be68]
  - @ilovecode33/app-updates@0.1.1

## 0.10.2

### Patch Changes

- fd1d325: Add `@ilovecode33/app-updates`: deployment version detection (`isNewerVersion`,
  `parseDeployedBuild`, `fetchDeployedBuild`), the one-click refresh contract
  (`updateNavigationUrl`, `clearUpdateMarker`), service-worker helpers (`registerServiceWorker`,
  `watchServiceWorkerUpdates`), the `useAppUpdate` React hook, and a shared `sw.js` that caches
  hashed assets, revalidates the HTML shell, and answers the update navigation with fresh markup.

  `okr-web` now consumes the package instead of keeping its own update hook and service worker: its
  `useAppUpdate.ts` and `public/sw.js` are gone, `main.tsx` registers the shared worker, and the
  build copies `sw.js` into the deploy output.

- fd1d325: Fix applying an available update needing two refreshes. **Update now** now navigates to
  `/?__refresh=<timestamp>` instead of prefetching the shell and reloading: the service worker
  answers that navigation with network markup and rewrites its cached shell only before the response
  settles, so the first click shows the new version while an offline update still falls back to the
  last good copy. The marker is removed from the address bar on boot without dropping other
  parameters or the sync-room hash.
- Updated dependencies [fd1d325]
  - @ilovecode33/app-updates@0.1.0

## 0.10.1

### Patch Changes

- 3d71a08: Show every objective that is running today in the dashboard's Current focus list, ordered
  by the days left, instead of only the three with the least time remaining. The help page describes
  the new behavior.

## 0.10.0

### Minor Changes

- 22bcf95: Add an optional `description` to key results, stored with the key result and editable in
  the objective editor's expanded panel; the OKR list shows it under the title. The field is
  additive and optional, so state stays at version 2 and older records keep reading, merging, and
  saving without a migration.

  Keep list rows quiet: a key result only shows its Save button once the value differs from the
  saved one, and the inline delete action is gone — key results are removed in the objective editor,
  while objective deletion keeps its confirmation.

  The privacy policy now lists key-result descriptions, so its accepted version is bumped and users
  are asked to accept the policy again.

### Patch Changes

- Updated dependencies [22bcf95]
  - @ilovecode33/okr-shared@1.1.0

## 0.9.4

### Patch Changes

- 2643f8a: Confirm saves in My OKRs with a toast: saving an objective, a key-result value, or the
  profile name now shows a short success message that times out or can be dismissed. `Toast` gains
  an exit animation: it keeps its message while animating out, then unmounts and calls the new
  `onExited` prop (instantly under `prefers-reduced-motion`), so a host can sequence messages
  without overlap. `Toast` also accepts a `--toast-offset` custom property so a host with a floating
  bottom bar can lift it clear of the dock.

  The single-slot host now lives in the library instead of the app: `toastMachine` in
  `@ilovecode33/ui-core` (built on `@ilovecode33/state-machine`) owns the lifecycle
  `hidden → shown → leaving → hidden`, merge-by-message counting, and the newest-request-wins rule,
  with its types in `@ilovecode33/ui-types`. `useToast` in `@ilovecode33/ui` keeps the countdown and
  drives `Toast`, so an app only renders the toast and composes the optional repeat count. Identical
  messages merge into one toast with a `×N` count and restart the countdown; different messages
  replace the current toast after it leaves.

- Updated dependencies [2643f8a]
  - @ilovecode33/ui@0.8.0
  - @ilovecode33/ui-types@0.8.0
  - @ilovecode33/ui-tokens@0.8.0

## 0.9.3

### Patch Changes

- b8fbf27: Replace the percent/number/currency unit modes with plain numeric key results. Write a
  unit such as `%` or `$` in the title when needed, and use a target of 100 for percentages. The
  stored document moves to version 2: reading a version 1 record drops the old `unit` field and the
  app writes the migrated copy back once. `formatValue` now takes `(value, locale?)` and the
  `KRUnit`/`KRUnitSchema` exports are removed.
- Updated dependencies [b8fbf27]
- Updated dependencies [b8fbf27]
- Updated dependencies [b8fbf27]
  - @ilovecode33/editor-core@0.1.4
  - @ilovecode33/persistence@0.2.1
  - @ilovecode33/ui-tokens@0.7.0
  - @ilovecode33/ui-types@0.7.0
  - @ilovecode33/okr-shared@1.0.0
  - @ilovecode33/ui@0.7.0

## 0.9.2

### Patch Changes

- 8f98063: Add a configurable per-key-result step (1–100, default 5) for the progress controls, so
  targets such as 180 are no longer tied to increments of 5. Older records without the optional
  field keep using 5.
- Updated dependencies [8f98063]
  - @ilovecode33/okr-shared@0.4.1

## 0.9.1

### Patch Changes

- a33230e: Auto-place custom Select menus upward when there is not enough room below, cap their
  height to the available space, and keep an open settings card above the floating dock so the
  language and theme dropdowns are fully visible on small screens.
- Updated dependencies [a33230e]
  - @ilovecode33/ui@0.6.1
  - @ilovecode33/ui-tokens@0.6.1
  - @ilovecode33/ui-types@0.6.1

## 0.9.0

### Minor Changes

- 54a2ac0: Add a first-launch welcome screen with a versioned privacy policy that requires explicit
  consent, stored as a separate versioned `onboarding` record; add Help, Privacy, and Open Source
  thanks pages in Settings, reachable via a header back button. Localized in English, Traditional
  Chinese, and German.

### Patch Changes

- 54a2ac0: Render the privacy, help, and open-source documents with `@ilovecode33/editor-core` in
  readonly mode. Lazy-load editor-core and prefetch all lazy views during browser idle time to avoid
  first-use delays.
- 54a2ac0: Add an AI rule that keeps the privacy, help, and open-source pages in sync with behavior
  changes across all locales, and correct mixed-script typos in the Traditional Chinese documents.

## 0.8.8

### Patch Changes

- 1a1a04a: Adopt `zod` across `@ilovecode33/okr-shared`, `@ilovecode33/okr-web`, and
  `@ilovecode33/ui` to validate persisted, synced, and preference payloads and infer TypeScript
  types from schemas.
- Updated dependencies [a1bbd90]
- Updated dependencies [1a1a04a]
  - @ilovecode33/okr-shared@0.4.0
  - @ilovecode33/ui@0.6.0
  - @ilovecode33/ui-tokens@0.6.0
  - @ilovecode33/ui-types@0.6.0

## 0.8.7

### Patch Changes

- ea3365c: Sync `DockNavigation`, `Segmented`, and `ThemeSwitcher` pill highlights with live drag
  position, remove sticky touch hover states and drag color lag, and center icon-only `okr-web` dock
  items.
- Updated dependencies [ea3365c]
  - @ilovecode33/ui@0.5.5
  - @ilovecode33/ui-tokens@0.5.5
  - @ilovecode33/ui-types@0.5.5

## 0.8.6

### Patch Changes

- d753869: Resolve `PUBLIC_APP_VERSION` at build time via a non-mutating Changesets dry-run
  (`changeset status --output`), and deploy production pushes to `main` directly without waiting for
  `release.yml` to merge the version-bump PR.

## 0.8.5

### Patch Changes

- 017533b: Prevent horizontal overflow inside `Sheet` bodies and form controls, keep `Stepper` sized
  to its content, and refine the `ObjectiveEditor` modal layout with grouped schedule fields,
  collapsible key result cards showing detailed summaries, and a sticky action bar.
- Updated dependencies [017533b]
- Updated dependencies [017533b]
- Updated dependencies [017533b]
  - @ilovecode33/ui@0.5.4
  - @ilovecode33/ui-tokens@0.5.4
  - @ilovecode33/ui-types@0.5.4

## 0.8.4

### Patch Changes

- 7732b76: Stop the About page from offering an update right after loading the newest build: compare
  the deployed build id as well as the version, ignore the first service worker install, and only
  name a "latest version" when it is actually newer. Production deploys now skip the intermediate
  build of a push that still carries a pending changeset (the version commit deploys next) and never
  run concurrently, so new content is no longer published under the previous version number.

## 0.8.3

### Patch Changes

- 46fd52a: Speed up `okr-web` cold launches with Cache-First static asset caching,
  Stale-While-Revalidate HTML navigation (refreshing cached HTML before manual updates), Cloudflare
  Pages `_headers`, and `React.lazy` code-splitting for `ObjectiveCard`, `ObjectiveEditor`,
  `SyncPanel`, `QrCode`, and `QrScanner`.

## 0.8.2

### Patch Changes

- 112f6a7: Add direct objective editing from Current focus and document Bun startup plus
  repository-wide Markdown formatting and lint commands. Add touch dismissal and background scroll
  locking to mobile sheets.
- 112f6a7: Move `Sheet` lifecycle and drag-to-dismiss gestures to `createSheetMachine` in
  `@ilovecode33/ui-core`, scope entrance `@keyframes` to the one-shot `opening` phase so drag
  release never replays the entrance animation, document the state-machine/animation rules, and
  resolve `@ilovecode33/*` workspace packages from built `dist` in `okr-web`.
- Updated dependencies [112f6a7]
- Updated dependencies [112f6a7]
  - @ilovecode33/ui@0.5.3
  - @ilovecode33/ui-tokens@0.5.3
  - @ilovecode33/ui-types@0.5.3

## 0.8.1

### Patch Changes

- Updated dependencies [5f37fc8]
- Updated dependencies [5f37fc8]
- Updated dependencies [5f37fc8]
  - @ilovecode33/ui@0.5.2
  - @ilovecode33/ui-tokens@0.5.2
  - @ilovecode33/ui-types@0.5.2

## 0.8.0

### Minor Changes

- 421dd21: Show the deployed latest app version when checking for updates, and wait for the user to
  choose Update now before reloading.
- de231cc: Detect new app versions automatically and let the user choose when to reload.

## 0.7.0

### Minor Changes

- fc3d129: Share the profile name through the sync room. It lives on the OKR document, so every
  device in the room shows the same dashboard title and the newer edit wins. A name saved only on
  this device by the previous release is copied into the document on the next load.

### Patch Changes

- Updated dependencies [fc3d129]
  - @ilovecode33/okr-shared@0.3.0

## 0.6.0

### Minor Changes

- cf7181e: Add a Profile setting for the user's name. The dashboard heading and document title
  become "<name>'s OKRs" (localized possessive), and the name is stored on the device through
  IndexedDB.

## 0.5.0

### Minor Changes

- 6225a31: Add an Updates row to the About card so installed PWAs and Safari home-screen bookmarks
  have an explicit refresh path: it checks the service worker on demand (and when the app becomes
  visible), shows "A new version is ready" when one is waiting, and reloads the app to apply it.

## 0.4.1

### Patch Changes

- 1819c1d: Joining a sync room now merges with the local document instead of replacing it, so an
  empty or partial room can no longer wipe a device that already has objectives. Only a fresh
  install still holding the untouched sample data adopts the room. Select menus wrapped in a label
  (quick length, unit, period, sort, accent) now close after choosing an option instead of reopening
  through the label's activation behavior.
- Updated dependencies [1819c1d]
  - @ilovecode33/ui@0.5.1
  - @ilovecode33/ui-tokens@0.5.1
  - @ilovecode33/ui-types@0.5.1

## 0.4.0

### Minor Changes

- 3711753: Make the app installable and add an Install card to Settings. The bottom dock is always
  minimized and a floating sync status chip sits to its left, opening the sync sheet; the status bar
  and browser chrome follow the resolved theme. A web manifest, maskable icons, an apple-touch-icon,
  and a network-first service worker make the app a standalone PWA; Chromium gets an "Add to Home
  Screen" button, iOS and other browsers get share/menu instructions, and an installed window shows
  "Installed".

### Patch Changes

- Updated dependencies [3711753]
  - @ilovecode33/ui@0.5.0
  - @ilovecode33/ui-tokens@0.5.0
  - @ilovecode33/ui-types@0.5.0

## 0.3.0

### Minor Changes

- ac9c746: Move the app onto a three-page bottom-navigation shell: **Dashboard**, **OKRs**, and
  **Settings**. The dashboard shows the summary and the objectives that are active today; the OKR
  list keeps the quarter filter, sort, and editing actions. Language, appearance, and sync move from
  the header into Settings, which opens the sync sheet from a single row.

## 0.2.0

### Minor Changes

- 95ae1f6: Add a personal, frontend-only OKR tracker and its shared domain package. The app uses CSS
  Modules, keeps each component's style and spec beside it, persists through the IndexedDB-backed
  `@ilovecode33/persistence` library, groups objectives into quarter buckets such as `2026 Q4`,
  listing an objective under every quarter its dates touch, with a quick 2-month preset and a
  day/percent countdown; remembers the quarter and sort filters across visits, ships English,
  Traditional Chinese, and German UI, and syncs two devices in realtime through a Cloudflare Durable
  Object WebSocket room. Room state is end-to-end encrypted with AES-GCM; the room key stays in the
  URL fragment, so the Worker only stores and relays ciphertext. Concurrent edits merge per
  objective and per key result with deletion tombstones instead of overwriting the whole document.
  Each device has an editable, persisted name for the connected-device list. Stored documents, saved
  sync rooms, and Durable Object room records are versioned and read through migrations, with
  backups for unreadable data and no overwriting of newer formats.

### Patch Changes

- Updated dependencies [95ae1f6]
- Updated dependencies [95ae1f6]
- Updated dependencies [95ae1f6]
- Updated dependencies [95ae1f6]
- Updated dependencies [95ae1f6]
- Updated dependencies [95ae1f6]
- Updated dependencies [95ae1f6]
  - @ilovecode33/ui-types@0.4.0
  - @ilovecode33/okr-shared@0.2.0
  - @ilovecode33/ui@0.4.0
  - @ilovecode33/persistence@0.2.0

All notable changes to `@ilovecode33/okr-web` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-11-27

### Added

- Initial frontend-only personal OKR app with objective and key-result editing, progress summaries,
  period and sort filters, and confirmed destructive actions.
- Local persistence through `@ilovecode33/okr-shared`, with sample data on first visit and
  appearance controls from the shared UI library.
