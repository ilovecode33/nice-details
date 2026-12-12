# Changelog

## 0.3.7

### Patch Changes

- ed43455: Serve right-sized images on the display wall: the manifest now exposes a `srcset` across
  the thumb/wall/full WebP variants, PhotoWall passes per-frame `sizes` (frame width × TILE_VW) so
  tiles download candidates matching their on-screen size, and the spotlight presentation modes
  offer `srcset` at `100vw` with high fetch priority for the current photo. Previously every tile
  downloaded the 1280px wall variant regardless of its on-screen size (~3× oversize on mobile),
  competing with first paint and causing decode jank during the pan; local mock measurements (30
  photos) show worst frame time dropping from 332ms to ~17ms and total image bytes falling sharply
  when tiles pick the 640px candidate. The same release hardens manifest compatibility: readers
  tolerate newer manifest versions best-effort (degraded rendering with per-variant fallbacks)
  instead of refusing them, per the additive-only wire contract in `@ilovecode33/image-gallery-r2`.

## 0.3.6

### Patch Changes

- c2ee9eb: Migrate the standalone image-gallery project into this monorepo: the frontend becomes
  `apps/image-gallery` (Vite, port 3202) and the Rust backend moves to `apps/image-gallery-api`
  (Cargo workspace, port 3001), sharing `packages/image-gallery-shared` (protobuf schema, generated
  types, frontend contracts) so the proto stays the single source of truth. Fullscreen helpers move
  into `@ilovecode33/photo-wall` (`enterFullscreen` / `exitFullscreen` / `isFullscreen`), and the
  frontend's styles are converted to colocated CSS Modules.

## 0.3.5

### Patch Changes

- ec96f65: Split large source modules into minimal single-purpose files organized in feature folders
  across shared libraries and frontend apps:

  - `@ilovecode33/md-render`, `@ilovecode33/photo-wall`, `@ilovecode33/ui-tokens`,
    `@ilovecode33/ui-core`, `@ilovecode33/editor-core`, and `@ilovecode33/okr-shared/period` now
    organize sub-algorithms and controllers inside focused folders (`src/<feature>/`) with colocated
    unit tests.
  - `@ilovecode33/ui` extracts `useScrollLock`, `hooks/sheet/`, `hooks/select/`, `hooks/dock/`,
    `hooks/deform/`, and `hooks/segmentPillDrag/` from interactive components (`Sheet`, `Select`,
    `DockNavigation`, `Segmented`).
  - `@ilovecode33/blog` splits `i18n/` and view components (`PostList`, `ArticleView`,
    `ServicesView`, `AboutView`, `SiteNavigation`) into colocated `.tsx`, `.module.css`, and
    `.spec.tsx` trios.
  - `@ilovecode33/ui-landing` organizes translations (`src/i18n/`), live previews (`src/previews/`),
    gallery cards (`src/details/`), photo-wall controls (`src/photoWall/`), reference sections
    (`src/reference/`), hero/routing helpers (`src/landing/`), and reference generation helpers
    (`scripts/reference/`) while documenting the granularity rule in `@ilovecode33/ai-rules`.

## 0.3.4

### Patch Changes

- 415a58c: Migrate workspace tooling to Vite 8, tsdown, Vitest, Oxlint, and Oxfmt, scope Turborepo
  cache env/inputs per app, and document infrastructure and caching standards in
  `packages/ai-rules`.

## 0.3.3

### Patch Changes

- 7552da2: Replace Rslib and Rsbuild with Bun (`scripts/bun-build-lib.ts` and
  `scripts/bun-build-app.ts`) across every library and frontend app, consolidate CI workflows
  (`verify` + `e2e` in `ci.yml`), add an external dependency update rule in `packages/ai-rules`, and
  update open-source notices and repository docs accordingly.

## 0.3.2

### Patch Changes

- 450e723: Format every workspace with `bun fmt` instead of Prettier: `bunfig.toml` holds the
  formatter settings (100 columns, wrapped prose), `.prettierignore` lists generated files,
  `bun run format` / `check:format` replace `format:md`, and `check:md` runs the format check plus
  markdownlint. No runtime behavior changes; each workspace is bumped because its sources were
  reformatted.

## 0.3.1

### Patch Changes

- b8fbf27: Keep library builds in place (`--no-clean`) so a build running next to a dev watcher does
  not remove `dist` and break app module resolution.

## 0.3.0

### Minor Changes

- 95ae1f6: Build the remaining workspace libraries in bundleless (transform) mode so per-module
  imports are preserved. Photo wall no longer exposes a separate `styles.css` subpath; its component
  CSS Modules ship with the component imports.

## 0.2.1

### Patch Changes

- 73ae073: Refresh README.md for every workspace with concise, current summaries and verified
  documentation links.

## 0.2.0

### Minor Changes

- Split PhotoWall into colocated component files with structural snapshots; extract WallImageSlot
  and frameVars and add colocated algorithm specs.

All notable changes to `@ilovecode33/photo-wall` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-11-26

### Added

- Initial extraction of the endless Photo Wall into a standalone library, with a seedable pure tile
  generator and a React renderer that loops seamlessly via a mirrored tile strip.
- Pure solvers for frame geometry, virtual-light shadows (including multi-light superposition and
  wall glows), and per-frame tile styling, usable without React or the DOM.
- Colocated Rstest algorithm specs and structural snapshots covering the solvers and both React
  components.
- CSS Modules for component styles, exported through a `styles.css` entry point and a stable
  `data-wall-frame` hook for querying frames.

### Changed

- Split the React layer into `src/components/` (`PhotoWall` and `WallImageSlot`), factoring frame
  variables and the geometry/light/tiles helpers into their own files.
