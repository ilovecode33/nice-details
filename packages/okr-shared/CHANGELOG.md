# Changelog

## 1.5.1

### Patch Changes

- 9578299: Split the 695-line `smartImport/plan.ts` into single-concern modules under
  `smartImport/plan/` (`records`, `normalize`, `dates`, `keyResult`, `create`, `update`, `summary`,
  and an `index` entry) per the minimum-granularity rule. Behaviour is unchanged; `planSmartImport`
  is still exported from the package entry.

## 1.5.0

### Minor Changes

- 49009eb: Add the Journal-OKR-AI feedback loop (multi-mode AI prompts with linked journal context
  and OKR backlinks), KR check-in history with pace indicators and trend sparklines, Quarter Review
  & Rollover, selective Smart Import with toast Undo, 20-version local snapshot history, Global
  Quick Search, and Playwright E2E coverage for `okr-web`.
- 4f56481: Include objective and key result IDs plus JSON schema instructions in the Copy for AI
  prompt, and add text-based Smart Import with a change preview and second confirmation step
  supporting creating, updating, and deleting objectives and key results.

## 1.4.0

### Minor Changes

- 4abdf69: Add a Journal module and route to `okr-web` backed by `@ilovecode33/editor-core/react`
  (`@lexical/react`) with a plugin-based atomic `DecoratorNode` inline OKR (Objective / Key Result)
  reference mechanism, feature-switchable editor controls, ISO year-week badges, quarter period
  filtering, schema-versioned `JournalEntry` persistence and sync in `@ilovecode33/okr-shared`, SWR
  query prefetching, and a dev/PR test environment overlay.

## 1.3.0

### Minor Changes

- 2dba065: Add an AI-ready prompt formatter (`formatActiveOkrsPrompt`) and a Dashboard action
  (`Copy for AI`) so users can copy all currently active-period objectives and key results to the
  clipboard for LLM optimization suggestions.

## 1.2.0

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

## 1.1.3

### Patch Changes

- 415a58c: Migrate workspace tooling to Vite 8, tsdown, Vitest, Oxlint, and Oxfmt, scope Turborepo
  cache env/inputs per app, and document infrastructure and caching standards in
  `packages/ai-rules`.

## 1.1.2

### Patch Changes

- 7552da2: Replace Rslib and Rsbuild with Bun (`scripts/bun-build-lib.ts` and
  `scripts/bun-build-app.ts`) across every library and frontend app, consolidate CI workflows
  (`verify` + `e2e` in `ci.yml`), add an external dependency update rule in `packages/ai-rules`, and
  update open-source notices and repository docs accordingly.

## 1.1.1

### Patch Changes

- 450e723: Format every workspace with `bun fmt` instead of Prettier: `bunfig.toml` holds the
  formatter settings (100 columns, wrapped prose), `.prettierignore` lists generated files,
  `bun run format` / `check:format` replace `format:md`, and `check:md` runs the format check plus
  markdownlint. No runtime behavior changes; each workspace is bumped because its sources were
  reformatted.

## 1.1.0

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

## 1.0.0

### Major Changes

- b8fbf27: Replace the percent/number/currency unit modes with plain numeric key results. Write a
  unit such as `%` or `$` in the title when needed, and use a target of 100 for percentages. The
  stored document moves to version 2: reading a version 1 record drops the old `unit` field and the
  app writes the migrated copy back once. `formatValue` now takes `(value, locale?)` and the
  `KRUnit`/`KRUnitSchema` exports are removed.

## 0.4.1

### Patch Changes

- 8f98063: Add a configurable per-key-result step (1–100, default 5) for the progress controls, so
  targets such as 180 are no longer tied to increments of 5. Older records without the optional
  field keep using 5.

## 0.4.0

### Minor Changes

- 1a1a04a: Adopt `zod` across `@ilovecode33/okr-shared`, `@ilovecode33/okr-web`, and
  `@ilovecode33/ui` to validate persisted, synced, and preference payloads and infer TypeScript
  types from schemas.

### Patch Changes

- a1bbd90: Add comprehensive colocated unit tests for every `@ilovecode33/okr-shared` module and
  enforce a repo-wide coverage baseline in CI through `bun run test:coverage`.

## 0.3.0

### Minor Changes

- fc3d129: Share the profile name through the sync room. It lives on the OKR document, so every
  device in the room shows the same dashboard title and the newer edit wins. A name saved only on
  this device by the previous release is copied into the document on the next load.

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

- 95ae1f6: Build the remaining workspace libraries in bundleless (transform) mode so per-module
  imports are preserved. Photo wall no longer exposes a separate `styles.css` subpath; its component
  CSS Modules ship with the component imports.

All notable changes to `@ilovecode33/okr-shared` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-11-27

### Added

- Initial framework-neutral OKR domain model with key results, objectives, periods, weights, and a
  versioned persisted state.
- Pure calculations for id creation, clamping, key result, objective, and overall progress, value
  formatting, sorting, and period collection.
- Deterministic sample data and validated `localStorage` load/save helpers that never throw.
