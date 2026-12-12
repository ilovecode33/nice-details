# Changelog

## 0.6.10

### Patch Changes

- Updated dependencies [1935b43]
  - @ilovecode33/md-render@0.4.1

## 0.6.9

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

## 0.6.8

### Patch Changes

- 342f3c5: Bring `blog`, `editor-app`, and `ui-tokens` in line with the ai-rules audit: blog gains
  scroll restoration, contextual Back with canonical fallback, and a `<Breadcrumb>` trail on
  articles, and drops its `:global(body)` layout hack and stale first-paint-only theme handling; the
  editor adopts the shared design tokens (44pt toolbar targets, focus rings, reduced-motion guards,
  runtime theme toggle using the shared theme constants) and gains its first unit tests; `ui-tokens`
  gains colocated specs for its accent generators and Swift/JSON token output.
- Updated dependencies [d61dfc5]
  - @ilovecode33/ui@0.16.2

## 0.6.7

### Patch Changes

- Updated dependencies [05b35cc]
  - @ilovecode33/ui@0.16.1

## 0.6.6

### Patch Changes

- Updated dependencies [297505b]
- Updated dependencies [6089794]
- Updated dependencies [6684a0a]
  - @ilovecode33/ui@0.16.0

## 0.6.5

### Patch Changes

- Updated dependencies [e20fa31]
  - @ilovecode33/ui@0.15.2

## 0.6.4

### Patch Changes

- Updated dependencies [2b4566c]
  - @ilovecode33/ui@0.15.1

## 0.6.3

### Patch Changes

- 184cdc8: Add `public/static/404.html` (with `Cache-Control: no-store`) and remove
  `/* /index.html 200` `_redirects` on Cloudflare Pages apps so missing `/static/*` chunks return
  `404` instead of poisoning `immutable` edge and browser caches with `200 text/html` SPA fallbacks.

## 0.6.2

### Patch Changes

- 042407b: List `ui-landing` (`https://ui-landing.ilovecode33.fyi`) in the production Services
  directory of `@ilovecode33/blog`.

## 0.6.1

### Patch Changes

- f38ce9b: Add `@ilovecode33/logger` (structured logger with plugin registry) and
  `@ilovecode33/telemetry` (logger plugin with PostHog HTTP/beacon transport, sensitive-key
  redaction, persistent cookie-free UV distinct IDs, SPA `$pageview` PV tracker, React 19 root error
  handlers, and `local`/`staging`/`production` environment resolution that disables reporting
  locally), and wire error monitoring + PV/UV tracking into `okr-web`, `ui-landing`, and `blog` with
  `staging` (PR preview) and `production` deploy environment tags.
- Updated dependencies [f38ce9b]
- Updated dependencies [f38ce9b]
  - @ilovecode33/logger@0.2.0
  - @ilovecode33/telemetry@0.2.0
  - @ilovecode33/ui@0.15.0

## 0.6.0

### Minor Changes

- 49009eb: Add a personalized accent color builder to `AccentSwitcher`. Selecting the personalized
  option opens a guided four-question modal (`PersonalizedAccentSheet`) that generates a WCAG AA
  contrast-safe light and dark accent palette with live preview and confirmation, and prompts to
  either use the saved personalized color or regenerate a new one on subsequent opens.

  Also extract the reusable `Watermark` component into `@ilovecode33/ui` (adopted by `okr-web`'s
  `TestEnvBanner` and showcased in `ui-landing`) and remove the trailing period after version
  strings in `okr-web` Settings.

### Patch Changes

- Updated dependencies [49009eb]
- Updated dependencies [4f56481]
- Updated dependencies [49009eb]
- Updated dependencies [4f56481]
- Updated dependencies [49009eb]
- Updated dependencies [49009eb]
- Updated dependencies [49009eb]
  - @ilovecode33/ui@0.14.0
  - @ilovecode33/md-render@0.4.0

## 0.5.3

### Patch Changes

- 34ff8ed: Portal `Select` menus to `document.body` at `--z-portal` with live viewport anchoring so
  dropdowns inside `Card` or other `backdrop-filter`/clipped containers are never covered by sibling
  cards or floating navigation bars, remove the per-card CSS workarounds in `blog` and `okr-web`,
  and document the universal rule in `@ilovecode33/ai-rules`.
- Updated dependencies [34ff8ed]
  - @ilovecode33/ui@0.13.5

## 0.5.2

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

- Updated dependencies [ec96f65]
  - @ilovecode33/md-render@0.3.1
  - @ilovecode33/ui@0.13.4

## 0.5.1

### Patch Changes

- d54d0af: Add `==text==` and theme-compatible `==text=={color}` highlight rendering to
  `@ilovecode33/md-render`, style highlight marks and update About copy in `@ilovecode33/blog`,
  merge and restructure the Bun/Turborepo/Vite toolchain blog post with sparse highlighted
  takeaways, and test `@ilovecode33/blog-api` routes dynamically against the post catalog.
- Updated dependencies [d54d0af]
  - @ilovecode33/md-render@0.3.0

## 0.5.0

### Minor Changes

- 9beb358: Decouple blog article content delivery into a dedicated Cloudflare Worker
  (`@ilovecode33/blog-api`) serving `/posts` and `/posts/:slug` from `@ilovecode33/blog-posts`, add
  `summarizeMarkdown` helpers in `@ilovecode33/md-render`, and update `@ilovecode33/blog` to fetch
  and render posts from the API.

### Patch Changes

- Updated dependencies [9beb358]
  - @ilovecode33/md-render@0.2.0

## 0.4.3

### Patch Changes

- fe97e09: Extract pure Markdown blog articles (`posts/*.md` with YAML frontmatter) into
  `@ilovecode33/blog-posts` and render them inside `@ilovecode33/blog` via `@ilovecode33/md-render`.
- Updated dependencies [fe97e09]
  - @ilovecode33/blog-posts@0.2.0

## 0.4.2

### Patch Changes

- 415a58c: Migrate workspace tooling to Vite 8, tsdown, Vitest, Oxlint, and Oxfmt, scope Turborepo
  cache env/inputs per app, and document infrastructure and caching standards in
  `packages/ai-rules`.
- Updated dependencies [415a58c]
  - @ilovecode33/md-render@0.1.2
  - @ilovecode33/ui@0.13.3

## 0.4.1

### Patch Changes

- 7552da2: Replace Rslib and Rsbuild with Bun (`scripts/bun-build-lib.ts` and
  `scripts/bun-build-app.ts`) across every library and frontend app, consolidate CI workflows
  (`verify` + `e2e` in `ci.yml`), add an external dependency update rule in `packages/ai-rules`, and
  update open-source notices and repository docs accordingly.
- Updated dependencies [7552da2]
  - @ilovecode33/md-render@0.1.1
  - @ilovecode33/ui@0.13.2

## 0.4.0

### Minor Changes

- 34628fe: Turn the blog home page into a post list and add a second Markdown article, "Moving 567
  tests from Rstest to Bun's test runner". Posts are discovered from `src/posts/*.md` (newest
  first), take their title from the document's first level-one heading, show a word-trimmed excerpt
  and the computed reading time, and open at a `/posts/<slug>` route that renders the sanitized
  Markdown; unknown slugs redirect to the list and the dock keeps Posts active on both routes.

### Patch Changes

- 450e723: Format every workspace with `bun fmt` instead of Prettier: `bunfig.toml` holds the
  formatter settings (100 columns, wrapped prose), `.prettierignore` lists generated files,
  `bun run format` / `check:format` replace `format:md`, and `check:md` runs the format check plus
  markdownlint. No runtime behavior changes; each workspace is bumped because its sources were
  reformatted.
- Updated dependencies [450e723]
  - @ilovecode33/ui@0.13.1

## 0.3.0

### Minor Changes

- 6725deb: Add `@ilovecode33/md-render`, a `marked`-based Markdown to HTML renderer for article
  content: GFM (tables, task lists), escaped raw HTML, unsafe link/image schemes replaced with `#`,
  stable de-duplicated heading ids, and a `renderMarkdownDocument` helper that also returns the
  heading outline, reading time, and an excerpt.

  The blog now publishes a Markdown article — "What Bun can do today", about the Bun 1.4 runtime,
  toolchain, and which of its features this repository does not use yet — imported as a raw string
  and rendered with the new library. The article page shows the computed reading time and a Markdown
  badge, Article typography covers code, quotes, lists, and a phone-scrollable comparison table, and
  the blog no longer loads `@ilovecode33/editor-core` for articles.

### Patch Changes

- Updated dependencies [6725deb]
  - @ilovecode33/md-render@0.1.0

## 0.2.12

### Patch Changes

- Updated dependencies [77950a6]
  - @ilovecode33/ui@0.13.0

## 0.2.11

### Patch Changes

- 950d9a0: Share the pre-paint theme bootstrap so a dark page never flashes the light base.
  `@ilovecode33/ui` gains a React-free `./theme` subpath with `themeBootstrapScript()` — an inline
  head script that sets `data-theme`, the page background, `theme-color`, and the iOS standalone
  status-bar style before the first stylesheet renders — plus `applyThemeChrome()` and
  `useThemeChrome()` for later switches, and `THEME_STORAGE_KEY` as the single storage key.

  okr-web previously only set an inline background and never `data-theme`, so the token palette
  stayed light until React mounted (the white flash); blog and ui-landing each carried their own
  copy of the theme script. All three apps now inject the shared script from their Rsbuild config,
  and the per-app copies are gone.

- Updated dependencies [950d9a0]
  - @ilovecode33/ui@0.12.0

## 0.2.10

### Patch Changes

- Updated dependencies [20d5011]
  - @ilovecode33/ui@0.11.0

## 0.2.9

### Patch Changes

- Updated dependencies [478af18]
  - @ilovecode33/ui@0.10.0

## 0.2.8

### Patch Changes

- Updated dependencies [61bbb75]
  - @ilovecode33/ui@0.9.0

## 0.2.7

### Patch Changes

- Updated dependencies [2643f8a]
  - @ilovecode33/ui@0.8.0

## 0.2.6

### Patch Changes

- Updated dependencies [b8fbf27]
- Updated dependencies [b8fbf27]
  - @ilovecode33/editor-core@0.1.4
  - @ilovecode33/ui@0.7.0

## 0.2.5

### Patch Changes

- Updated dependencies [a33230e]
  - @ilovecode33/ui@0.6.1

## 0.2.4

### Patch Changes

- Updated dependencies [1a1a04a]
  - @ilovecode33/ui@0.6.0

## 0.2.3

### Patch Changes

- Updated dependencies [ea3365c]
  - @ilovecode33/ui@0.5.5

## 0.2.2

### Patch Changes

- d753869: Resolve `PUBLIC_APP_VERSION` at build time via a non-mutating Changesets dry-run
  (`changeset status --output`), and deploy production pushes to `main` directly without waiting for
  `release.yml` to merge the version-bump PR.

## 0.2.1

### Patch Changes

- 23152e1: Resolve `/services` links per environment: keep `blog` pointing to `/`, link PR previews
  to matching `pr-<N>.*.pages.dev` deployments via hostname or `PUBLIC_PR_NUMBER`, and hide apps
  that have no production deployment when running in production.

## 0.2.0

### Minor Changes

- 017533b: Add `/services` navigation page to Blog app

  - New `/services` route that lists all monorepo services (Blog, UI component gallery, Editor demo,
    My OKRs) with external links
  - Blog now wraps in `UIFoundation` with full i18n (en, zh-TW, de) for all user-facing text
  - Added language, theme and accent pickers on the About page for live customization
  - Updated DockNavigation to include Services link
  - Blog becomes the monorepo entry point

### Patch Changes

- Updated dependencies [017533b]
- Updated dependencies [017533b]
- Updated dependencies [017533b]
  - @ilovecode33/ui@0.5.4

## 0.1.7

### Patch Changes

- Updated dependencies [112f6a7]
- Updated dependencies [112f6a7]
  - @ilovecode33/ui@0.5.3

## 0.1.6

### Patch Changes

- Updated dependencies [5f37fc8]
- Updated dependencies [5f37fc8]
- Updated dependencies [5f37fc8]
  - @ilovecode33/ui@0.5.2

## 0.1.5

### Patch Changes

- Updated dependencies [1819c1d]
  - @ilovecode33/ui@0.5.1

## 0.1.4

### Patch Changes

- Updated dependencies [3711753]
  - @ilovecode33/ui@0.5.0

## 0.1.3

### Patch Changes

- Updated dependencies [95ae1f6]
- Updated dependencies [95ae1f6]
- Updated dependencies [95ae1f6]
- Updated dependencies [95ae1f6]
- Updated dependencies [95ae1f6]
  - @ilovecode33/editor-core@0.1.3
  - @ilovecode33/ui@0.4.0

## 0.1.2

### Patch Changes

- 73ae073: Refresh README.md for every workspace with concise, current summaries and verified
  documentation links.
- Updated dependencies [a6d7829]
- Updated dependencies [73ae073]
- Updated dependencies [a6d7829]
- Updated dependencies [430d577]
- Updated dependencies [2295ad4]
- Updated dependencies [a6d7829]
- Updated dependencies [c85cbdf]
- Updated dependencies [a6d7829]
- Updated dependencies [851dfe1]
- Updated dependencies [5f303cc]
- Updated dependencies [a6d7829]
  - @ilovecode33/ui@0.3.2
  - @ilovecode33/editor-core@0.1.2

## 0.1.1

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @ilovecode33/ui@0.3.1
  - @ilovecode33/editor-core@0.1.1

All notable changes to the internal app `@ilovecode33/blog` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-11-25

### Added

- Initial internal blog as a React Router single-page app with Posts and About routes, wrapped in
  `UIFoundation` so surfaces, controls and motion come from the shared design tokens.
- Reusable `DockNavigation` for site navigation: a collapsed-by-default dock with real `href`s for
  accessibility and router-driven selection.
- Readonly article rendering through the `createEditor` SDK, with a visible Readonly mode badge and
  cleanup on unmount.

### Changed

- Static assets are now cached by Cloudflare Pages through a declarative `public/_headers` rule
  instead of the zone API: hashed `/static/*` files get a one-year immutable cache, while HTML is
  left unmatched so every deployment serves fresh markup.
