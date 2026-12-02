# Library and package conventions

Scope: Applies to every shared library and SDK under `packages/*`. Package-specific APIs and
commands live in each package's own `README.md`.

## 1. Public entry and boundaries

- **Single public entry.** Export the supported public API from `src/index.ts`. Do not instruct
  consumers to import internal module paths unless explicitly documented as a package subpath (such
  as `@ilovecode33/ui/styles.css`).
- **No app-specific logic.** Reusable packages must contain no routing, API data fetching, feature
  flags, or knowledge of any consuming host app.
- **No host i18n dependencies.** Pass user-facing strings through props or options with English
  defaults; localization belongs to each host application.
- **Type ownership.** Design-system renderer packages (`@ilovecode33/ui` and `@ilovecode33/ui-core`)
  place shared types in `@ilovecode33/ui-types` grouped by domain rather than re-exporting them.
  Standalone libraries and SDKs (such as `@ilovecode33/editor-core`, `@ilovecode33/photo-wall`,
  `@ilovecode33/okr-shared`, `@ilovecode33/persistence`, `@ilovecode33/app-updates`,
  `@ilovecode33/md-render`, and `@ilovecode33/state-machine`) own their types locally and export
  them from `src/index.ts`.

## 2. File granularity and styles

- **Minimum granularity & folder grouping.** Keep every hand-authored module at the smallest
  cohesive granularity (single responsibility; avoid accumulating unrelated helpers or multiple
  stages in one large file such as a 200+ line `merge.ts`). Organize multi-part domain modules into
  feature folders (`src/<feature>/<part>.ts` + `<part>.spec.ts` + `index.ts`) and add new logic as a
  focused file rather than growing branches inside existing files. Because libraries build with
  `entry: ["src/**/*.ts"]` in unbundled mode, nested folders preserve per-module tree-shaking.
- **Colocated UI components.** React components inside libraries live in `src/components/` as a
  same-name trio (`<Component>.tsx`, `<Component>.module.css`, `<Component>.spec.tsx`).
  Subcomponents must not live inside another component's file.
- **Bundleless output.** Libraries build with `tsdown` (`scripts/tsdown-lib.mjs`) in unbundled mode
  (`unbundle: true`) so component CSS Module imports stay attached to each component and consumers
  bundle only what they import.

## 3. Deterministic tests and snapshots

- **Colocated unit tests.** Every component and non-trivial source module has a colocated spec
  (`vitest run --config ../../vitest.shared.mts`, configured with `happy-dom`, jest-dom matchers,
  `fake-indexeddb`, and `scripts/vitest-setup.ts`).
- **Structural snapshots.** Component specs that capture structural snapshots keep them under
  `src/components/__snapshots__/<Component>.spec.tsx.snap` via a shared helper in `src/test-utils/`
  that normalizes generated IDs and resets persisted globals (`localStorage`, `data-theme`,
  `data-accent`, `lang`). Snapshots assert DOM structure, roles, ARIA, `data-*` slots, and CSS
  Module classes only; never hand-edit `.snap` files — regenerate deliberately with
  `bunx vitest run --config ../../vitest.shared.mts -u` in that package.
- **Deterministic fixtures and teardown.** Tests must not rely on real timers, `Date.now()`,
  unseeded randomness, or network access. Destroy mounted controllers, remove temporary DOM hosts,
  and clear listeners in `afterEach` so cases never leak state.
- **Checks.** Keep `typecheck` (`tsc --noEmit`), `build`, and `test` green via
  `bunx turbo run typecheck build test --filter=<workspace>`.

---

See also: [rule index](../README.md), [`AGENTS.md`](../../../AGENTS.md).
