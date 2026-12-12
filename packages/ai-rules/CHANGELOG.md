# Changelog

## 0.1.21

### Patch Changes

- 7d3690d: Seed a mock gallery (3 photos) into the cat preview environment before the Lighthouse
  audit runs, so preview scores measure the real `/show` rendering path instead of an empty gallery
  shell (which inflated Performance to 99). The seed writes the same WebP variant objects and
  catalog rows the admin upload path produces (`apps/cat-gallery/scripts/seed-lighthouse-mock.mjs`,
  idempotent per preview slug, non-blocking on failure), and the preview comment labels the scores
  as a mock-gallery synthetic baseline only when seeding succeeded. The toolchain rule now requires
  representative content for preview audits, enforced by a `lighthouse-mock-seed` check in
  `check:rules`.
- 7927d8a: Run Lighthouse for cat-gallery: the shared lighthouse action now audits the preview
  deployment (`/show`) on every affected PR and the production deployment on deploy, with the score
  summary posted to the PR preview comment — matching blog, ui-landing, and okr-web. The toolchain
  rule now requires Lighthouse coverage for every browser-facing frontend app, enforced by a
  `lighthouse-coverage` check in `check:rules`.
- 82a53da: Add the Dev Dashboard (`apps/dev-dashboard`, served at `dev-dashboard.ilovecode33.fyi`):
  a single-page internal index of what is running where — production environments from the app
  registry, live per-branch previews discovered from Cloudflare Workers/Pages, open PRs with check
  status from the GitHub API, a D1/R2/Workers resource inventory, and links into the repo knowledge
  base. Data is aggregated server-side (the Cloudflare token stays in Worker secrets; every source
  degrades independently). Includes preview/deploy workflows mirroring the existing Worker patterns
  (per-branch preview workers, Lighthouse on preview and production), covered by the
  `lighthouse-coverage` check.
- 52367a4: Add task-graph scheduling rules: classify every serial edge (data, control, shared-state,
  fail-fast), run read-only verification as parallel waves, and enforce the machine-checkable graph
  invariants (Turbo `^build` edges, justified root script chains, independent CI jobs, rule index
  completeness) in `check:rules`. Also records the self-driving measurement rule (decidable
  questions are measured with `gh`/`cf`, not deferred), documents the local `gh` and `cf` CLIs in
  the toolchain rule, and lands the measured CI verdict: `verify` job steps are not split into
  parallel jobs because per-job setup (~10s median) dwarfs the movable steps (~1s median) and
  `verify` is off the CI critical path.

## 0.1.20

### Patch Changes

- cc66ed5: Unify Cloudflare deploys on a single API token: the Worker workflows (`deploy-blog-api`,
  `deploy-okr-realtime`, `deploy-cat-gallery`) now use the `CLOUDFLARE_API_TOKEN` repository secret
  instead of a separate `CLOUDFLARE_WORKERS_API_TOKEN`, matching the Pages workflows. The token
  carries the union of scopes (Pages, Workers Scripts, Durable Objects, D1, and R2 edit); the old
  secret can be deleted once this lands.

## 0.1.19

### Patch Changes

- 49009eb: Add the `Breadcrumb` component (`@ilovecode33/ui` + `@ilovecode33/ui-types`) with
  accessible hierarchical trail semantics, standalone type-checked examples, live preview, and
  Component details showcase.

  Establish a unified routing and contextual back-navigation convention across frontend apps
  (`04-routing-and-navigation.md`), replacing scattered route flags with a single route model,
  history-aware contextual Back buttons with canonical parent fallback, and `Breadcrumb` trails in
  both `ui-landing` and `okr-web`.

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

## 0.1.18

### Patch Changes

- 4abdf69: Add a Journal module and route to `okr-web` backed by `@ilovecode33/editor-core/react`
  (`@lexical/react`) with a plugin-based atomic `DecoratorNode` inline OKR (Objective / Key Result)
  reference mechanism, feature-switchable editor controls, ISO year-week badges, quarter period
  filtering, schema-versioned `JournalEntry` persistence and sync in `@ilovecode33/okr-shared`, SWR
  query prefetching, and a dev/PR test environment overlay.

## 0.1.17

### Patch Changes

- 34ff8ed: Portal `Select` menus to `document.body` at `--z-portal` with live viewport anchoring so
  dropdowns inside `Card` or other `backdrop-filter`/clipped containers are never covered by sibling
  cards or floating navigation bars, remove the per-card CSS workarounds in `blog` and `okr-web`,
  and document the universal rule in `@ilovecode33/ai-rules`.

## 0.1.16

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

## 0.1.15

### Patch Changes

- 415a58c: Migrate workspace tooling to Vite 8, tsdown, Vitest, Oxlint, and Oxfmt, scope Turborepo
  cache env/inputs per app, and document infrastructure and caching standards in
  `packages/ai-rules`.

## 0.1.14

### Patch Changes

- 7552da2: Replace Rslib and Rsbuild with Bun (`scripts/bun-build-lib.ts` and
  `scripts/bun-build-app.ts`) across every library and frontend app, consolidate CI workflows
  (`verify` + `e2e` in `ci.yml`), add an external dependency update rule in `packages/ai-rules`, and
  update open-source notices and repository docs accordingly.

## 0.1.13

### Patch Changes

- 450e723: Format every workspace with `bun fmt` instead of Prettier: `bunfig.toml` holds the
  formatter settings (100 columns, wrapped prose), `.prettierignore` lists generated files,
  `bun run format` / `check:format` replace `format:md`, and `check:md` runs the format check plus
  markdownlint. No runtime behavior changes; each workspace is bumped because its sources were
  reformatted.

## 0.1.12

### Patch Changes

- 61bbb75: Document the drag-deformation vocabulary and contract: elastic drag deformation, press
  bloom, pill slide, bar drag deformation, and deform target, with the one-pointer-owner,
  transform-only-while- dragging, reduced-motion, and spring-back rules that the dock and segmented
  pill follow.

## 0.1.11

### Patch Changes

- 54a2ac0: Add production deployment workflow for `@ilovecode33/ui-landing` (Cloudflare Pages, push
  to main, workflow_dispatch, Lighthouse check).
- 54a2ac0: Add a first-launch welcome screen with a versioned privacy policy that requires explicit
  consent, stored as a separate versioned `onboarding` record; add Help, Privacy, and Open Source
  thanks pages in Settings, reachable via a header back button. Localized in English, Traditional
  Chinese, and German.
- 54a2ac0: Add an AI rule that keeps the privacy, help, and open-source pages in sync with behavior
  changes across all locales, and correct mixed-script typos in the Traditional Chinese documents.

## 0.1.10

### Patch Changes

- a1bbd90: Run the coverage baseline gate as an explicit step in the required CI `test` check so a
  drop below the recorded floors blocks merging.
- a1bbd90: Add comprehensive colocated unit tests for every `@ilovecode33/okr-shared` module and
  enforce a repo-wide coverage baseline in CI through `bun run test:coverage`.

## 0.1.9

### Patch Changes

- 35c9a1a: Reorganize `packages/ai-rules/` into numbered topic groups (`01-design`, `02-ui`,
  `03-architecture`, `04-workflow`), generalize UI, migration, and shared-library rules across all
  projects, and update cross-links.

## 0.1.8

### Patch Changes

- eba5fe7: Document `lint` and `test` as required CI checks on `main`.

## 0.1.7

### Patch Changes

- d753869: Resolve `PUBLIC_APP_VERSION` at build time via a non-mutating Changesets dry-run
  (`changeset status --output`), and deploy production pushes to `main` directly without waiting for
  `release.yml` to merge the version-bump PR.

## 0.1.6

### Patch Changes

- 017533b: Add `packages/ai-rules/changesets.md` requiring a matching `.changeset/*.md` file before
  every commit that modifies a workspace, and link it from `AGENTS.md`, `README.md`,
  `git-workflow.md`, and the rule index.

## 0.1.5

### Patch Changes

- 7732b76: Add the deployment workflows rule: production deploys skip a push that still carries a
  pending changeset, are dispatched for the version commit, and never overlap.

## 0.1.4

### Patch Changes

- 112f6a7: Add direct objective editing from Current focus and document Bun startup plus
  repository-wide Markdown formatting and lint commands. Add touch dismissal and background scroll
  locking to mobile sheets.
- 112f6a7: Move `Sheet` lifecycle and drag-to-dismiss gestures to `createSheetMachine` in
  `@ilovecode33/ui-core`, scope entrance `@keyframes` to the one-shot `opening` phase so drag
  release never replays the entrance animation, document the state-machine/animation rules, and
  resolve `@ilovecode33/*` workspace packages from built `dist` in `okr-web`.

## 0.1.3

### Patch Changes

- 95ae1f6: Add frontend project conventions for CSS Modules and same-name component, style, and test
  files.

## 0.1.2

### Patch Changes

- 1a91833: Update the git workflow rule now that the repository is public and main branch protection
  is enabled.
- 11e1e84: Add the no-direct-push-to-main workflow rule and a local pre-push guard.
- 73ae073: Refresh README.md for every workspace with concise, current summaries and verified
  documentation links.

## 0.1.1

### Patch Changes

- Split the project quality rules into per-topic Markdown documents and add rules for photo-wall and
  editor-core.

All notable changes to `@ilovecode33/ai-rules` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-11-26

### Added

- Internal workspace (private, not published to npm) holding the project's AI rules as plain
  Markdown documents split by topic and indexed from its `README.md`.
- Rules for design principles, mobile-first, user-first/touch-first, floating surfaces, component
  entry and release exit criteria, deprecation, and a PR checklist.
- Package-specific rule files for `@ilovecode33/photo-wall` and `@ilovecode33/editor-core`.
- `AGENTS.md` now points to this workspace instead of duplicating rule content.
