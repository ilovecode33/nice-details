# Changelog

## 0.17.0

### Patch Changes

- @ilovecode33/ui-tokens@0.17.0

## 0.16.2

### Patch Changes

- Updated dependencies [342f3c5]
  - @ilovecode33/ui-tokens@0.16.2

## 0.16.1

### Patch Changes

- @ilovecode33/ui-tokens@0.16.1

## 0.16.0

### Patch Changes

- @ilovecode33/ui-tokens@0.16.0

## 0.15.2

### Patch Changes

- @ilovecode33/ui-tokens@0.15.2

## 0.15.1

### Patch Changes

- @ilovecode33/ui-tokens@0.15.1

## 0.15.0

### Minor Changes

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

### Patch Changes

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

- 49009eb: Add a personalized accent color builder to `AccentSwitcher`. Selecting the personalized
  option opens a guided four-question modal (`PersonalizedAccentSheet`) that generates a WCAG AA
  contrast-safe light and dark accent palette with live preview and confirmation, and prompts to
  either use the saved personalized color or regenerate a new one on subsequent opens.

  Also extract the reusable `Watermark` component into `@ilovecode33/ui` (adopted by `okr-web`'s
  `TestEnvBanner` and showcased in `ui-landing`) and remove the trailing period after version
  strings in `okr-web` Settings.

- 49009eb: Add a three-tier global corner-radius configuration (`sharp`, `default`, `rounded`) to
  `@ilovecode33/ui-tokens`, `ThemeProvider`, `useTheme`, `UIFoundation`, and `themeBootstrapScript`
  (`data-radius` attribute persisted under `gallery.radius`), plus an interactive preview on
  `ui-landing`'s `/reference/ThemeProvider` page.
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

- Updated dependencies [49009eb]
- Updated dependencies [49009eb]
  - @ilovecode33/ui-tokens@0.14.0

## 0.13.5

### Patch Changes

- @ilovecode33/ui-tokens@0.13.5

## 0.13.4

### Patch Changes

- Updated dependencies [ec96f65]
  - @ilovecode33/ui-tokens@0.13.4

## 0.13.3

### Patch Changes

- 415a58c: Migrate workspace tooling to Vite 8, tsdown, Vitest, Oxlint, and Oxfmt, scope Turborepo
  cache env/inputs per app, and document infrastructure and caching standards in
  `packages/ai-rules`.
- Updated dependencies [415a58c]
  - @ilovecode33/ui-tokens@0.13.3

## 0.13.2

### Patch Changes

- 7552da2: Replace Rslib and Rsbuild with Bun (`scripts/bun-build-lib.ts` and
  `scripts/bun-build-app.ts`) across every library and frontend app, consolidate CI workflows
  (`verify` + `e2e` in `ci.yml`), add an external dependency update rule in `packages/ai-rules`, and
  update open-source notices and repository docs accordingly.
- Updated dependencies [7552da2]
  - @ilovecode33/ui-tokens@0.13.2

## 0.13.1

### Patch Changes

- 450e723: Format every workspace with `bun fmt` instead of Prettier: `bunfig.toml` holds the
  formatter settings (100 columns, wrapped prose), `.prettierignore` lists generated files,
  `bun run format` / `check:format` replace `format:md`, and `check:md` runs the format check plus
  markdownlint. No runtime behavior changes; each workspace is bumped because its sources were
  reformatted.
- Updated dependencies [450e723]
  - @ilovecode33/ui-tokens@0.13.1

## 0.13.0

### Patch Changes

- @ilovecode33/ui-tokens@0.13.0

## 0.12.0

### Patch Changes

- @ilovecode33/ui-tokens@0.12.0

## 0.11.0

### Patch Changes

- @ilovecode33/ui-tokens@0.11.0

## 0.10.0

### Patch Changes

- @ilovecode33/ui-tokens@0.10.0

## 0.9.0

### Patch Changes

- @ilovecode33/ui-tokens@0.9.0

## 0.8.0

### Minor Changes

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

### Patch Changes

- @ilovecode33/ui-tokens@0.8.0

## 0.7.0

### Patch Changes

- b8fbf27: Keep library builds in place (`--no-clean`) so a build running next to a dev watcher does
  not remove `dist` and break app module resolution.
- Updated dependencies [b8fbf27]
  - @ilovecode33/ui-tokens@0.7.0

## 0.6.1

### Patch Changes

- @ilovecode33/ui-tokens@0.6.1

## 0.6.0

### Patch Changes

- @ilovecode33/ui-tokens@0.6.0

## 0.5.5

### Patch Changes

- @ilovecode33/ui-tokens@0.5.5

## 0.5.4

### Patch Changes

- @ilovecode33/ui-tokens@0.5.4

## 0.5.3

### Patch Changes

- @ilovecode33/ui-tokens@0.5.3

## 0.5.2

### Patch Changes

- @ilovecode33/ui-tokens@0.5.2

## 0.5.1

### Patch Changes

- @ilovecode33/ui-tokens@0.5.1

## 0.5.0

### Patch Changes

- @ilovecode33/ui-tokens@0.5.0

## 0.4.0

### Minor Changes

- 95ae1f6: Add `@ilovecode33/state-machine`, a minimal typed state machine (states, events, guards,
  actions; no interpreter, timers, or runtime dependencies), and move press handling onto it.
  `ui-core` exposes `createGestureMachine` (`idle → pressing → armed → dragging`) with long-press
  and scroll-handoff guards; `useDeform`/`Deformable` drive it from pointer events and report
  `onGesture` snapshots. `Select` and `Switch` consume those snapshots instead of keeping their own
  long-press timers, document listeners, pointer capture, and click suppression. The Switch arms
  after 250ms (the Select keeps 450ms), and `Field` captions no longer activate a Select or Switch
  inside them when clicked.

### Patch Changes

- 95ae1f6: Build the remaining workspace libraries in bundleless (transform) mode so per-module
  imports are preserved. Photo wall no longer exposes a separate `styles.css` subpath; its component
  CSS Modules ship with the component imports.
- Updated dependencies [95ae1f6]
  - @ilovecode33/ui-tokens@0.4.0

## 0.3.2

### Patch Changes

- 73ae073: Refresh README.md for every workspace with concise, current summaries and verified
  documentation links.
- Updated dependencies [73ae073]
  - @ilovecode33/ui-tokens@0.3.2

## 0.3.1

### Patch Changes

- @ilovecode33/ui-tokens@0.3.1

All notable changes to `@ilovecode33/ui-types` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.3.0] - 2026-11-26

### Added

- Initial package of shared, framework-portable types, grouped by domain: appearance, deformation,
  disclosure, feedback, fields, floating surfaces, foundation, lists, media, navigation, primitives,
  selection, sheets, toggles and ARIA semantics. Each module exposes the state, event and prop types
  for its domain.
- Theme, accent and foundation contracts that reference the `Accent` union from
  `@ilovecode33/ui-tokens`, with JSDoc for the resolved theme, controlled locale and dictionary
  fields.
- JSDoc on public prop types for non-obvious behavior, such as directional deformation under reduced
  motion, the anchor-positioning requirement for halo portals, and anchors in dock items.

### Changed

- These types replace the local `types.ts` module previously shipped by `@ilovecode33/ui-core`;
  consumers should import them from `@ilovecode33/ui-types` instead.
- The package ships at `0.3.0`, matching the rest of the UI family so all `@ilovecode33/ui*`
  packages can be upgraded as one unit.
