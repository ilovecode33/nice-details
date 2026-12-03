# Changelog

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
