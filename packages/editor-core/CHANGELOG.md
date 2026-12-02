# Changelog

## 0.1.7

### Patch Changes

- 415a58c: Migrate workspace tooling to Vite 8, tsdown, Vitest, Oxlint, and Oxfmt, scope Turborepo
  cache env/inputs per app, and document infrastructure and caching standards in
  `packages/ai-rules`.

## 0.1.6

### Patch Changes

- 7552da2: Replace Rslib and Rsbuild with Bun (`scripts/bun-build-lib.ts` and
  `scripts/bun-build-app.ts`) across every library and frontend app, consolidate CI workflows
  (`verify` + `e2e` in `ci.yml`), add an external dependency update rule in `packages/ai-rules`, and
  update open-source notices and repository docs accordingly.

## 0.1.5

### Patch Changes

- 450e723: Format every workspace with `bun fmt` instead of Prettier: `bunfig.toml` holds the
  formatter settings (100 columns, wrapped prose), `.prettierignore` lists generated files,
  `bun run format` / `check:format` replace `format:md`, and `check:md` runs the format check plus
  markdownlint. No runtime behavior changes; each workspace is bumped because its sources were
  reformatted.

## 0.1.4

### Patch Changes

- b8fbf27: Keep library builds in place (`--no-clean`) so a build running next to a dev watcher does
  not remove `dist` and break app module resolution.

## 0.1.3

### Patch Changes

- 95ae1f6: Build the remaining workspace libraries in bundleless (transform) mode so per-module
  imports are preserved. Photo wall no longer exposes a separate `styles.css` subpath; its component
  CSS Modules ship with the component imports.

## 0.1.2

### Patch Changes

- 73ae073: Refresh README.md for every workspace with concise, current summaries and verified
  documentation links.

## 0.1.1

### Patch Changes

- Add Rstest coverage for the createEditor contract and document the SDK API.

All notable changes to `@ilovecode33/editor-core` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-11-26

### Added

- Initial release of the framework-agnostic Lexical SDK, exposing `createEditor` and typed
  controller/state contracts.
- Synchronous HTML/text commits: `setHTML` uses a discrete Lexical update so `getHTML()` and
  `getText()` observe the new state immediately, including during creation with `initialHTML`, and
  getters read committed state synchronously.
- Rich-text editing with bold, italic and h1–h3 headings, undo/redo history, readonly mode,
  `onChange`/`onStateChange` reporting, and `destroy` cleanup.
- Colocated Rstest coverage (`editor.spec.ts`) next to the SDK source.
