# Changelog

## 0.1.11

### Patch Changes

- aef6e1b: Add the design-system `Link` component: theme-accent styling from tokens, 2px accent
  focus ring, optional leading icon, and `external` mode (new tab + `rel="noopener noreferrer"` +
  suffix arrow icon + screen-reader suffix). Wired into the landing component gallery (Navigation
  group, live example) and migrated every raw `<a>` in UI-based apps to it (auth-gatekeeper,
  cat-gallery, dev-dashboard, image-gallery). Every web app that lacked one now ships
  `favicon.svg` + `favicon.ico` in `public/`, linked from `index.html` (blog, cat-gallery,
  dev-dashboard, editor, image-gallery, ui-landing). The frontend conventions now require both,
  enforced by `check:rules` (`raw-anchor`, `favicon-missing` in the workspace-conventions
  checkpoint).
- Updated dependencies [aef6e1b]
  - @ilovecode33/ui@0.17.0

## 0.1.10

### Patch Changes

- 342f3c5: Bring `blog`, `editor-app`, and `ui-tokens` in line with the ai-rules audit: blog gains
  scroll restoration, contextual Back with canonical fallback, and a `<Breadcrumb>` trail on
  articles, and drops its `:global(body)` layout hack and stale first-paint-only theme handling; the
  editor adopts the shared design tokens (44pt toolbar targets, focus rings, reduced-motion guards,
  runtime theme toggle using the shared theme constants) and gains its first unit tests; `ui-tokens`
  gains colocated specs for its accent generators and Swift/JSON token output.
- Updated dependencies [d61dfc5]
  - @ilovecode33/ui@0.16.2

## 0.1.9

### Patch Changes

- Updated dependencies [4abdf69]
  - @ilovecode33/editor-core@0.2.0

## 0.1.8

### Patch Changes

- Updated dependencies [ec96f65]
  - @ilovecode33/editor-core@0.1.8

## 0.1.7

### Patch Changes

- 415a58c: Migrate workspace tooling to Vite 8, tsdown, Vitest, Oxlint, and Oxfmt, scope Turborepo
  cache env/inputs per app, and document infrastructure and caching standards in
  `packages/ai-rules`.
- Updated dependencies [415a58c]
  - @ilovecode33/editor-core@0.1.7

## 0.1.6

### Patch Changes

- 7552da2: Replace Rslib and Rsbuild with Bun (`scripts/bun-build-lib.ts` and
  `scripts/bun-build-app.ts`) across every library and frontend app, consolidate CI workflows
  (`verify` + `e2e` in `ci.yml`), add an external dependency update rule in `packages/ai-rules`, and
  update open-source notices and repository docs accordingly.
- Updated dependencies [7552da2]
  - @ilovecode33/editor-core@0.1.6

## 0.1.5

### Patch Changes

- 450e723: Format every workspace with `bun fmt` instead of Prettier: `bunfig.toml` holds the
  formatter settings (100 columns, wrapped prose), `.prettierignore` lists generated files,
  `bun run format` / `check:format` replace `format:md`, and `check:md` runs the format check plus
  markdownlint. No runtime behavior changes; each workspace is bumped because its sources were
  reformatted.
- Updated dependencies [450e723]
  - @ilovecode33/editor-core@0.1.5

## 0.1.4

### Patch Changes

- Updated dependencies [b8fbf27]
  - @ilovecode33/editor-core@0.1.4

## 0.1.3

### Patch Changes

- Updated dependencies [95ae1f6]
  - @ilovecode33/editor-core@0.1.3

## 0.1.2

### Patch Changes

- 73ae073: Refresh README.md for every workspace with concise, current summaries and verified
  documentation links.
- Updated dependencies [73ae073]
  - @ilovecode33/editor-core@0.1.2

## 0.1.1

### Patch Changes

- Updated dependencies
  - @ilovecode33/editor-core@0.1.1

All notable changes to the internal app `@ilovecode33/editor-app` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-11-21

### Added

- Initial internal WYSIWYG demo built on `@ilovecode33/editor-core` via `createEditor`, seeded with
  sample HTML and focused on load.
- Toolbar commands for bold, italic and H1–H3 headings, with `is-active` and `aria-pressed` state
  synced from `onStateChange` and the editor selection kept when a button is pressed.
- Live output panel showing the current HTML and a character count updated on every `onChange`, with
  a safe fallback for the empty state.
