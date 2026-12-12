# Changelog

## 0.17.0

No changes in this release.

## 0.16.2

### Patch Changes

- 342f3c5: Bring `blog`, `editor-app`, and `ui-tokens` in line with the ai-rules audit: blog gains
  scroll restoration, contextual Back with canonical fallback, and a `<Breadcrumb>` trail on
  articles, and drops its `:global(body)` layout hack and stale first-paint-only theme handling; the
  editor adopts the shared design tokens (44pt toolbar targets, focus rings, reduced-motion guards,
  runtime theme toggle using the shared theme constants) and gains its first unit tests; `ui-tokens`
  gains colocated specs for its accent generators and Swift/JSON token output.

## 0.16.1

No changes in this release.

## 0.16.0

No changes in this release.

## 0.15.2

No changes in this release.

## 0.15.1

No changes in this release.

## 0.15.0

No changes in this release.

## 0.14.0

### Minor Changes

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

## 0.13.5

No changes in this release.

## 0.13.4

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

## 0.13.3

### Patch Changes

- 415a58c: Migrate workspace tooling to Vite 8, tsdown, Vitest, Oxlint, and Oxfmt, scope Turborepo
  cache env/inputs per app, and document infrastructure and caching standards in
  `packages/ai-rules`.

## 0.13.2

### Patch Changes

- 7552da2: Replace Rslib and Rsbuild with Bun (`scripts/bun-build-lib.ts` and
  `scripts/bun-build-app.ts`) across every library and frontend app, consolidate CI workflows
  (`verify` + `e2e` in `ci.yml`), add an external dependency update rule in `packages/ai-rules`, and
  update open-source notices and repository docs accordingly.

## 0.13.1

### Patch Changes

- 450e723: Format every workspace with `bun fmt` instead of Prettier: `bunfig.toml` holds the
  formatter settings (100 columns, wrapped prose), `.prettierignore` lists generated files,
  `bun run format` / `check:format` replace `format:md`, and `check:md` runs the format check plus
  markdownlint. No runtime behavior changes; each workspace is bumped because its sources were
  reformatted.

## 0.13.0

No changes in this release.

## 0.12.0

No changes in this release.

## 0.11.0

No changes in this release.

## 0.10.0

No changes in this release.

## 0.9.0

No changes in this release.

## 0.8.0

No changes in this release.

## 0.7.0

### Patch Changes

- b8fbf27: Keep library builds in place (`--no-clean`) so a build running next to a dev watcher does
  not remove `dist` and break app module resolution.

## 0.6.1

No changes in this release.

## 0.6.0

No changes in this release.

## 0.5.5

No changes in this release.

## 0.5.4

No changes in this release.

## 0.5.3

No changes in this release.

## 0.5.2

No changes in this release.

## 0.5.1

No changes in this release.

## 0.5.0

No changes in this release.

## 0.4.0

### Patch Changes

- 95ae1f6: Build the remaining workspace libraries in bundleless (transform) mode so per-module
  imports are preserved. Photo wall no longer exposes a separate `styles.css` subpath; its component
  CSS Modules ship with the component imports.

## 0.3.2

### Patch Changes

- 73ae073: Refresh README.md for every workspace with concise, current summaries and verified
  documentation links.

## 0.3.1

No changes in this release.

All notable changes to `@ilovecode33/ui-tokens` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.3.0] - 2026-11-26

### Added

- Derived token recipes (`DERIVED`, `DERIVED_LIGHT`) and their CSS variable name maps, covering the
  background gradient, icon sizes, portal layer, dock and glow timing, and segmented/button halo
  mixes. Light-theme overrides keep white edges visible on light tracks.
- A `./styles.css` export pointing at `generated/styles.css`, so consumers can import the generated
  stylesheet directly.
- JSDoc for the exported palettes, surfaces, glass material, scales, safe-area tokens and generator
  functions, including the accepted color formats and the output of each renderer.

### Changed

- The generators now emit the derived recipes into all three outputs: CSS custom properties for
  light/dark/system themes (with `var()`/`color-mix()` left intact so runtime accent overrides still
  cascade), `tokens.json`, and a SwiftUI `Derived` enum in `Tokens.swift` that keeps the CSS recipes
  as raw strings.
- The package ships at `0.3.0`, matching the rest of the UI family so all `@ilovecode33/ui*`
  packages can be upgraded as one unit.
