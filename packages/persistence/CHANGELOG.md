# Changelog

## 0.2.4

### Patch Changes

- 415a58c: Migrate workspace tooling to Vite 8, tsdown, Vitest, Oxlint, and Oxfmt, scope Turborepo
  cache env/inputs per app, and document infrastructure and caching standards in
  `packages/ai-rules`.

## 0.2.3

### Patch Changes

- 7552da2: Replace Rslib and Rsbuild with Bun (`scripts/bun-build-lib.ts` and
  `scripts/bun-build-app.ts`) across every library and frontend app, consolidate CI workflows
  (`verify` + `e2e` in `ci.yml`), add an external dependency update rule in `packages/ai-rules`, and
  update open-source notices and repository docs accordingly.

## 0.2.2

### Patch Changes

- 450e723: Format every workspace with `bun fmt` instead of Prettier: `bunfig.toml` holds the
  formatter settings (100 columns, wrapped prose), `.prettierignore` lists generated files,
  `bun run format` / `check:format` replace `format:md`, and `check:md` runs the format check plus
  markdownlint. No runtime behavior changes; each workspace is bumped because its sources were
  reformatted.

## 0.2.1

### Patch Changes

- b8fbf27: Keep library builds in place (`--no-clean`) so a build running next to a dev watcher does
  not remove `dist` and break app module resolution.

## 0.2.0

### Minor Changes

- 95ae1f6: Add an IndexedDB-backed persistence library with typed key-value and table stores.

All notable changes to `@ilovecode33/persistence` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-11-27

### Added

- IndexedDB-backed typed key-value store with `get`, `set`, `delete`, `clear`, `has`, `count`,
  `keys`, and `entries`.
- IndexedDB-backed table store with `add`, `put`, `get`, `delete`, `clear`, `has`, `count`,
  `getAll`, `getAllKeys`, and index queries.
- Additive schema upgrades, optional `autoIncrement`, secondary indexes, and an `onUpgrade` hook.
- Injectable `IDBFactory` for tests and non-browser runtimes, plus `PersistenceError` with the
  original DOMException as `cause`.
