# Changelog

## 0.3.11

### Patch Changes

- Updated dependencies [1935b43]
  - @ilovecode33/md-render@0.4.1

## 0.3.10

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
  - @ilovecode33/ui-types@0.17.0

## 0.3.9

### Patch Changes

- 9cd178c: Add a Three.js hero backdrop to the landing page: two translucent wave ribbons and
  drifting flat-shaded primitives in a lazily loaded canvas layer behind the hero type. Colours are
  read from the --accent and --text-dim tokens, so the scene follows the active theme and accent;
  with `prefers-reduced-motion` it renders a single still frame, and the CSS ambient gradient
  remains the fallback when WebGL is unavailable.

## 0.3.8

### Patch Changes

- Updated dependencies [ed43455]
  - @ilovecode33/photo-wall@0.3.7

## 0.3.7

### Patch Changes

- Updated dependencies [c2ee9eb]
  - @ilovecode33/photo-wall@0.3.6

## 0.3.6

### Patch Changes

- 9a4f57b: Split the two oversized `ui-landing` stylesheets into imported parts per the
  minimum-granularity rule: `app.css` (330 lines) into `appHero.css` + `appPhotoWall.css`, and
  `ComponentReference.module.css` (557 lines, shared by ten files) into `referenceShell.css` +
  `referencePreview.css` + `referenceProps.css` imported in original order by the module file.
  Verified in the build output that all scoped class mappings survive the split.
- 0937d90: Add `Calendar` and `FloatingBar` to the Component details section (Forms card inline
  calendar picker with status readout; Floating group collapsible top bar demo), so every shipped
  component appears in a real usage scenario. New `floating.showBar` / `floating.hideBar` /
  `floating.collapse` / `floating.expand` locale strings.
- Updated dependencies [d61dfc5]
  - @ilovecode33/ui@0.16.2
  - @ilovecode33/ui-types@0.16.2

## 0.3.5

### Patch Changes

- Updated dependencies [05b35cc]
  - @ilovecode33/ui@0.16.1
  - @ilovecode33/ui-types@0.16.1

## 0.3.4

### Patch Changes

- 6089794: Merge `Stepper` into `NumberField` (adding `onValueChange` to `NumberField`, migrating
  `okr-web` and `ui-landing`, and removing `Stepper`), group the Reference component directory by
  `T0`/`T1`/`T2` tiers, and surface extensible status badges (marking 11 components as Experimental
  🧪) in both Reference titles/sidebar and Roadmap.
- 23b1e54: Add a Feature Matrix section to the roadmap (`roadmap.en.md`, `roadmap.zh-TW.md`,
  `roadmap.de.md`) marking per component which shipped features it has: drag deform, press bounce,
  glow, glass, and spring transitions.
- Updated dependencies [297505b]
- Updated dependencies [6089794]
- Updated dependencies [6684a0a]
  - @ilovecode33/ui@0.16.0
  - @ilovecode33/ui-types@0.16.0

## 0.3.3

### Patch Changes

- Updated dependencies [e20fa31]
  - @ilovecode33/ui@0.15.2
  - @ilovecode33/ui-types@0.15.2

## 0.3.2

### Patch Changes

- Updated dependencies [2b4566c]
  - @ilovecode33/ui@0.15.1
  - @ilovecode33/ui-types@0.15.1

## 0.3.1

### Patch Changes

- 184cdc8: Add `public/static/404.html` (with `Cache-Control: no-store`) and remove
  `/* /index.html 200` `_redirects` on Cloudflare Pages apps so missing `/static/*` chunks return
  `404` instead of poisoning `immutable` edge and browser caches with `200 text/html` SPA fallbacks.

## 0.3.0

### Minor Changes

- f38ce9b: Add the `DateRangePicker` component (`@ilovecode33/ui` + `@ilovecode33/ui-types`)
  supporting two-click calendar range selection with hover preview, caller-supplied quick-range
  presets (such as 1 week, 1 month, 2 months, and 3 months), mobile bottom `Sheet` presentation, and
  range band highlighting in `Calendar`, plus memoized `Intl.DateTimeFormat` instances for instant
  opening.

  Portal `Toast`, `Sheet`, `AlertDialog`, `ActionSheet`, and `PhotoViewer` directly to
  `document.body` so ancestor `backdrop-filter` or `transform` containers (such as `Card` in the T0
  showcase) never trap their `position: fixed` viewport positioning.

  Add built-in auto-dismiss (`duration`, defaulting to `3000ms` when `onDismiss` is provided; `0` to
  disable) to `Toast` and tighten `DEFAULT_TOAST_DURATION_MS` from `4000ms` to `3000ms` so
  standalone toasts dismiss automatically instead of lingering indefinitely.

  Add a spring-animated sliding selection indicator and dot scale transition to `RadioGroup` (with
  `:active` tactile feedback, `:focus-visible` ring, and `prefers-reduced-motion` support), and add
  open/close scale-and-fade transitions to `Select`.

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
  - @ilovecode33/ui-types@0.15.0
  - @ilovecode33/ui@0.15.0

## 0.2.0

### Minor Changes

- 49009eb: Add the `Breadcrumb` component (`@ilovecode33/ui` + `@ilovecode33/ui-types`) with
  accessible hierarchical trail semantics, standalone type-checked examples, live preview, and
  Component details showcase.

  Establish a unified routing and contextual back-navigation convention across frontend apps
  (`04-routing-and-navigation.md`), replacing scattered route flags with a single route model,
  history-aware contextual Back buttons with canonical parent fallback, and `Breadcrumb` trails in
  both `ui-landing` and `okr-web`.

- 49009eb: Render Mermaid `flowchart` / `graph` fenced code blocks directly to theme-reactive inline
  SVG in `@ilovecode33/md-render` using semantic CSS tokens (`--accent`, `--accent-soft`,
  `--accent-tint`, `--accent-ink`, `--bg-elevated`, `--border`, `--text`).

  Add a localized, theme-colored `UIFoundation` composition management flowchart to both the
  `ui-landing` Roadmap page and the `UIFoundation` API reference live preview.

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

### Patch Changes

- Updated dependencies [49009eb]
- Updated dependencies [4f56481]
- Updated dependencies [49009eb]
- Updated dependencies [4f56481]
- Updated dependencies [49009eb]
- Updated dependencies [49009eb]
- Updated dependencies [49009eb]
  - @ilovecode33/ui-types@0.14.0
  - @ilovecode33/ui@0.14.0
  - @ilovecode33/md-render@0.4.0
  - @ilovecode33/app-updates@0.3.0

## 0.1.24

### Patch Changes

- 34ff8ed: Portal `Select` menus to `document.body` at `--z-portal` with live viewport anchoring so
  dropdowns inside `Card` or other `backdrop-filter`/clipped containers are never covered by sibling
  cards or floating navigation bars, remove the per-card CSS workarounds in `blog` and `okr-web`,
  and document the universal rule in `@ilovecode33/ai-rules`.
- Updated dependencies [34ff8ed]
  - @ilovecode33/ui@0.13.5
  - @ilovecode33/ui-types@0.13.5

## 0.1.23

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
  - @ilovecode33/photo-wall@0.3.5
  - @ilovecode33/ui@0.13.4
  - @ilovecode33/ui-types@0.13.4

## 0.1.22

### Patch Changes

- 415a58c: Migrate workspace tooling to Vite 8, tsdown, Vitest, Oxlint, and Oxfmt, scope Turborepo
  cache env/inputs per app, and document infrastructure and caching standards in
  `packages/ai-rules`.
- Updated dependencies [415a58c]
  - @ilovecode33/photo-wall@0.3.4
  - @ilovecode33/ui@0.13.3
  - @ilovecode33/ui-types@0.13.3

## 0.1.21

### Patch Changes

- 7552da2: Replace Rslib and Rsbuild with Bun (`scripts/bun-build-lib.ts` and
  `scripts/bun-build-app.ts`) across every library and frontend app, consolidate CI workflows
  (`verify` + `e2e` in `ci.yml`), add an external dependency update rule in `packages/ai-rules`, and
  update open-source notices and repository docs accordingly.
- Updated dependencies [7552da2]
  - @ilovecode33/photo-wall@0.3.3
  - @ilovecode33/ui@0.13.2
  - @ilovecode33/ui-types@0.13.2

## 0.1.20

### Patch Changes

- 450e723: Format every workspace with `bun fmt` instead of Prettier: `bunfig.toml` holds the
  formatter settings (100 columns, wrapped prose), `.prettierignore` lists generated files,
  `bun run format` / `check:format` replace `format:md`, and `check:md` runs the format check plus
  markdownlint. No runtime behavior changes; each workspace is bumped because its sources were
  reformatted.
- Updated dependencies [450e723]
  - @ilovecode33/photo-wall@0.3.2
  - @ilovecode33/ui@0.13.1
  - @ilovecode33/ui-types@0.13.1

## 0.1.19

### Patch Changes

- Updated dependencies [77950a6]
  - @ilovecode33/ui@0.13.0
  - @ilovecode33/ui-types@0.13.0

## 0.1.18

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
  - @ilovecode33/ui-types@0.12.0

## 0.1.17

### Patch Changes

- 20d5011: Grab the dock's pill from anywhere. A press anywhere on the floating navigation bar now
  positions the pill at the nearest slot under the finger before the same gesture continues as a
  drag, so moving the selection no longer needs a click first or a drag that starts on the active
  pill.

  `useSegmentPillDrag` gains `gestureOwner: 'internal' | 'external'` (default `internal`, so
  `Segmented` keeps its pill-only drag) and exposes `gesture.start/move/end`. `FloatingBar` accepts
  `axis`, `touchAction`, and `onGesture`, so the bar owns the single gesture while the pill rides
  it. The collapse toggle stops its press from reaching the drag surface, and `GestureSnapshot` now
  reports `pointerType` and `cancelled`.

- Updated dependencies [20d5011]
  - @ilovecode33/ui@0.11.0
  - @ilovecode33/ui-types@0.11.0

## 0.1.16

### Patch Changes

- 478af18: Give the progress bar the translucent glass material. The track keeps the themed
  `--track` fill but gains the glass hairline highlight and backdrop blur, and the fill uses the
  heavier accent glass (`--seg-thumb-solid`, the same recipe as the Switch's on state) with an inset
  highlight and a soft halo, so the bar reads as one glass capsule instead of two opaque rectangles.
  Without `backdrop-filter` support the fill falls back to the plain accent. The public
  `data-ui="progress-track"` slot uses the same recipe, so in-app inline progress bars match the
  shared component.
- Updated dependencies [478af18]
  - @ilovecode33/ui@0.10.0
  - @ilovecode33/ui-types@0.10.0

## 0.1.15

### Patch Changes

- 61bbb75: Make the floating navigation bar deform like a `Deformable` surface, driven by the same
  drag that slides its pill. `useSegmentPillDrag` gains `deformTarget: 'pill' | 'surface'` (default
  `'pill'`, so `Segmented` keeps its pill-owned deformation): with `'surface'` the dock's
  `useDeform` style — lean, stretch/squash, press bloom — is applied to the outer `FloatingBar`
  surface through `surfaceStyle` and `glowPulse`, and the pill only slides. A press anywhere on the
  bar now starts the deformation (like the sync chip next to it), the pill drag still only starts on
  the selected item, the bar's translate is subtracted from the pill's inner shift so the pill
  tracks the finger, and the surface uses `touch-action: pan-y` and carries a transform only while
  dragging.
- Updated dependencies [61bbb75]
  - @ilovecode33/ui@0.9.0
  - @ilovecode33/ui-types@0.9.0

## 0.1.14

### Patch Changes

- Updated dependencies [2643f8a]
  - @ilovecode33/ui@0.8.0
  - @ilovecode33/ui-types@0.8.0

## 0.1.13

### Patch Changes

- b8fbf27: Let the Stepper value be clicked to type a number directly (Enter or blur commits, Escape
  cancels), and update the generated component reference.
- Updated dependencies [b8fbf27]
- Updated dependencies [b8fbf27]
  - @ilovecode33/photo-wall@0.3.1
  - @ilovecode33/ui-types@0.7.0
  - @ilovecode33/ui@0.7.0

## 0.1.12

### Patch Changes

- Updated dependencies [a33230e]
  - @ilovecode33/ui@0.6.1
  - @ilovecode33/ui-types@0.6.1

## 0.1.11

### Patch Changes

- c8018c4: Attach `ui-landing.ilovecode33.fyi` as the production custom domain for
  `@ilovecode33/ui-landing` with a proxied CNAME to `ilovecode33-ui.pages.dev`, and document the
  setup.

## 0.1.10

### Patch Changes

- 1a1a04a: Adopt `zod` across `@ilovecode33/okr-shared`, `@ilovecode33/okr-web`, and
  `@ilovecode33/ui` to validate persisted, synced, and preference payloads and infer TypeScript
  types from schemas.
- Updated dependencies [1a1a04a]
  - @ilovecode33/ui@0.6.0
  - @ilovecode33/ui-types@0.6.0

## 0.1.9

### Patch Changes

- ea3365c: Sync `DockNavigation`, `Segmented`, and `ThemeSwitcher` pill highlights with live drag
  position, remove sticky touch hover states and drag color lag, and center icon-only `okr-web` dock
  items.
- Updated dependencies [ea3365c]
  - @ilovecode33/ui@0.5.5
  - @ilovecode33/ui-types@0.5.5

## 0.1.8

### Patch Changes

- 017533b: Serve standalone ComponentReference views on real `/reference/<ComponentName>` client
  routes, expand live previews across interactive and draggable UI components, and add a Playwright
  component E2E and visual baseline suite.
- Updated dependencies [017533b]
- Updated dependencies [017533b]
- Updated dependencies [017533b]
  - @ilovecode33/ui@0.5.4
  - @ilovecode33/ui-types@0.5.4

## 0.1.7

### Patch Changes

- Updated dependencies [112f6a7]
- Updated dependencies [112f6a7]
  - @ilovecode33/ui@0.5.3
  - @ilovecode33/ui-types@0.5.3

## 0.1.6

### Patch Changes

- 5f37fc8: Add a generated component and hook reference page with live previews, API details,
  examples, and syntax-highlighted usage.
- Updated dependencies [5f37fc8]
- Updated dependencies [5f37fc8]
- Updated dependencies [5f37fc8]
  - @ilovecode33/ui@0.5.2
  - @ilovecode33/ui-types@0.5.2

## 0.1.5

### Patch Changes

- Updated dependencies [1819c1d]
  - @ilovecode33/ui@0.5.1
  - @ilovecode33/ui-types@0.5.1

## 0.1.4

### Patch Changes

- Updated dependencies [3711753]
  - @ilovecode33/ui@0.5.0
  - @ilovecode33/ui-types@0.5.0

## 0.1.3

### Patch Changes

- Updated dependencies [95ae1f6]
- Updated dependencies [95ae1f6]
- Updated dependencies [95ae1f6]
- Updated dependencies [95ae1f6]
- Updated dependencies [95ae1f6]
  - @ilovecode33/ui-types@0.4.0
  - @ilovecode33/photo-wall@0.3.0
  - @ilovecode33/ui@0.4.0

## 0.1.2

### Patch Changes

- cdaf137: Refresh the hero as a quiet editorial layout with an ambient accent wash, move preference
  controls below the actions, and keep the floating dock out of the fullscreen hero.
- 73ae073: Refresh README.md for every workspace with concise, current summaries and verified
  documentation links.
- 9de4e1d: Restore the saved scroll position before React mounts so a refresh never flashes the hero
  first.
- b38cb4d: Serve cached HTML immediately and revalidate in the background, and lazy-load all
  below-the-fold component demos so the hero paints first.
- 8dd91e1: Lazy-load the Photo Wall demo behind an IntersectionObserver with an idle prefetch, and
  register a production service worker so repeat opens serve cached assets.
- c9ac7b1: Add PR-only Cloudflare Pages preview deploys and document the intended ui.ilovecode33.fyi
  production domain without enabling production deployment yet.
- fe5a92f: Preserve the exact scroll position across refreshes of the lazy-loaded component details.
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
  - @ilovecode33/ui-types@0.3.2
  - @ilovecode33/photo-wall@0.2.1

## 0.1.1

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @ilovecode33/ui@0.3.1
  - @ilovecode33/photo-wall@0.2.0
  - @ilovecode33/ui-types@0.3.1

All notable changes to the internal app `@ilovecode33/ui-landing` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-11-26

### Added

- Internal component gallery for `@ilovecode33/ui`, with a table of contents generated from a single
  `COMPONENT_GROUPS` source of truth and demo cards that show components in real usage scenarios
  rather than isolated showcases.
- Interactive Photo Wall demo built on the real `@ilovecode33/photo-wall` renderer: drag or
  arrow-key virtual lights, adjust frame depth, light height and softness, and reset the scene.
- Localized user-facing copy in `en` (default), `zh-TW` and `de` through the app-level i18n module.

### Changed

- Demos rely on stable `data-ui` slots instead of hashed class names, so the gallery keeps working
  across library styling refactors.
