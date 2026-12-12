# Changelog

## 0.17.0

### Minor Changes

- aef6e1b: Add the design-system `Link` component: theme-accent styling from tokens, 2px accent
  focus ring, optional leading icon, and `external` mode (new tab + `rel="noopener noreferrer"` +
  suffix arrow icon + screen-reader suffix). Wired into the landing component gallery (Navigation
  group, live example) and migrated every raw `<a>` in UI-based apps to it (auth-gatekeeper,
  cat-gallery, dev-dashboard, image-gallery). Every web app that lacked one now ships
  `favicon.svg` + `favicon.ico` in `public/`, linked from `index.html` (blog, cat-gallery,
  dev-dashboard, editor, image-gallery, ui-landing). The frontend conventions now require both,
  enforced by `check:rules` (`raw-anchor`, `favicon-missing` in the workspace-conventions
  checkpoint).

### Patch Changes

- @ilovecode33/ui-core@0.17.0
  - @ilovecode33/ui-tokens@0.17.0
  - @ilovecode33/ui-types@0.17.0

## 0.16.2

### Patch Changes

- d61dfc5: Split `PersonalizedAccentSheet` (336 lines) further per the subcomponent rule: the
  question panel moved to an internal `AccentQuestionStep` and the generated-palette panel to an
  internal `AccentPreviewStep`, each with colocated specs, following the existing
  `WizardStepper`/`PalettePreview` pattern. Behaviour unchanged.
- Updated dependencies [342f3c5]
  - @ilovecode33/ui-tokens@0.16.2
  - @ilovecode33/ui-types@0.16.2
  - @ilovecode33/ui-core@0.16.2

## 0.16.1

### Patch Changes

- 05b35cc: Split sheet-internal views out of `PersonalizedAccentSheet` into their own colocated
  modules (`WizardStepper`, `PalettePreview`) per the subcomponent rule, tokenize hardcoded sizes in
  `Thumbnail`, `Avatar`, `ProgressBar`, and `ActivityIndicator`, and add `prefers-reduced-motion`
  guards to `ActivityIndicator`, `FloatingBar`, `ProgressBar`, `Skeleton`, and `ThemeSwitcher`.
- @ilovecode33/ui-core@0.16.1
  - @ilovecode33/ui-tokens@0.16.1
  - @ilovecode33/ui-types@0.16.1

## 0.16.0

### Minor Changes

- 6089794: Merge `Stepper` into `NumberField` (adding `onValueChange` to `NumberField`, migrating
  `okr-web` and `ui-landing`, and removing `Stepper`), group the Reference component directory by
  `T0`/`T1`/`T2` tiers, and surface extensible status badges (marking 11 components as Experimental
  🧪) in both Reference titles/sidebar and Roadmap.

### Patch Changes

- 297505b: Add elastic press feedback to `Button` and `Segmented`: buttons now spring back with the
  shared spring easing (and respect `prefers-reduced-motion`), and segmented items squash on press
  with the same spring return as Switch, Checkbox, and RadioGroup.
- 6684a0a: Fix `RadioGroup` checked indicator dot color: use a hollow accent ring with an accent
  inner dot instead of a filled accent disc with an ink dot, so the selected dot is no longer
  near-black in dark mode.
- @ilovecode33/ui-core@0.16.0
  - @ilovecode33/ui-tokens@0.16.0
  - @ilovecode33/ui-types@0.16.0

## 0.15.2

### Patch Changes

- e20fa31: Add tactile `:active` press scale spring feedback (`scale(0.94)` with `--spring-dur` /
  `--spring-ease` and `prefers-reduced-motion` support) to `Switch` track and knob to match
  `Checkbox`.
- @ilovecode33/ui-core@0.15.2
  - @ilovecode33/ui-tokens@0.15.2
  - @ilovecode33/ui-types@0.15.2

## 0.15.1

### Patch Changes

- 2b4566c: Mount portaled overlays (`Sheet`, `AlertDialog`, `ActionSheet`, `Toast`, `PhotoViewer`)
  inside a dedicated `document.body > [data-ui-portal-root]` carrying `UIFoundation`'s base class so
  `user-select: none` (and text selection inside form controls) remains active on portaled dialogs
  and sheets.
- @ilovecode33/ui-core@0.15.1
  - @ilovecode33/ui-tokens@0.15.1
  - @ilovecode33/ui-types@0.15.1

## 0.15.0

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

- Updated dependencies [f38ce9b]
  - @ilovecode33/ui-types@0.15.0
  - @ilovecode33/ui-core@0.15.0
  - @ilovecode33/ui-tokens@0.15.0

## 0.14.0

### Minor Changes

- 49009eb: Add the `Breadcrumb` component (`@ilovecode33/ui` + `@ilovecode33/ui-types`) with
  accessible hierarchical trail semantics, standalone type-checked examples, live preview, and
  Component details showcase.

  Establish a unified routing and contextual back-navigation convention across frontend apps
  (`04-routing-and-navigation.md`), replacing scattered route flags with a single route model,
  history-aware contextual Back buttons with canonical parent fallback, and `Breadcrumb` trails in
  both `ui-landing` and `okr-web`.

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

- 4f56481: Scale up and highlight the `DockNavigation` sliding pill thumb with a spring transition
  while activated during press or drag gestures.
- 4f56481: Animate mobile modal bottom sheets (`Sheet`, `ActionSheet`, and `AlertDialog`) sliding
  down smoothly when dismissed, and keep `okr-web` modal overlays mounted through their exit
  transition.
- Updated dependencies [49009eb]
- Updated dependencies [4f56481]
- Updated dependencies [49009eb]
- Updated dependencies [49009eb]
- Updated dependencies [49009eb]
  - @ilovecode33/ui-types@0.14.0
  - @ilovecode33/ui-core@0.14.0
  - @ilovecode33/ui-tokens@0.14.0

## 0.13.5

### Patch Changes

- 34ff8ed: Portal `Select` menus to `document.body` at `--z-portal` with live viewport anchoring so
  dropdowns inside `Card` or other `backdrop-filter`/clipped containers are never covered by sibling
  cards or floating navigation bars, remove the per-card CSS workarounds in `blog` and `okr-web`,
  and document the universal rule in `@ilovecode33/ai-rules`.
- @ilovecode33/ui-core@0.13.5
  - @ilovecode33/ui-tokens@0.13.5
  - @ilovecode33/ui-types@0.13.5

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

- Updated dependencies [ec96f65]
  - @ilovecode33/ui-core@0.13.4
  - @ilovecode33/ui-tokens@0.13.4
  - @ilovecode33/ui-types@0.13.4

## 0.13.3

### Patch Changes

- 415a58c: Migrate workspace tooling to Vite 8, tsdown, Vitest, Oxlint, and Oxfmt, scope Turborepo
  cache env/inputs per app, and document infrastructure and caching standards in
  `packages/ai-rules`.
- Updated dependencies [415a58c]
  - @ilovecode33/ui-core@0.13.3
  - @ilovecode33/ui-tokens@0.13.3
  - @ilovecode33/ui-types@0.13.3

## 0.13.2

### Patch Changes

- 7552da2: Replace Rslib and Rsbuild with Bun (`scripts/bun-build-lib.ts` and
  `scripts/bun-build-app.ts`) across every library and frontend app, consolidate CI workflows
  (`verify` + `e2e` in `ci.yml`), add an external dependency update rule in `packages/ai-rules`, and
  update open-source notices and repository docs accordingly.
- Updated dependencies [7552da2]
  - @ilovecode33/ui-core@0.13.2
  - @ilovecode33/ui-tokens@0.13.2
  - @ilovecode33/ui-types@0.13.2

## 0.13.1

### Patch Changes

- 450e723: Format every workspace with `bun fmt` instead of Prettier: `bunfig.toml` holds the
  formatter settings (100 columns, wrapped prose), `.prettierignore` lists generated files,
  `bun run format` / `check:format` replace `format:md`, and `check:md` runs the format check plus
  markdownlint. No runtime behavior changes; each workspace is bumped because its sources were
  reformatted.
- Updated dependencies [450e723]
  - @ilovecode33/ui-core@0.13.1
  - @ilovecode33/ui-tokens@0.13.1
  - @ilovecode33/ui-types@0.13.1

## 0.13.0

### Minor Changes

- 77950a6: Add **Settings → Backup → Export backup**: downloads one zip with everything the app
  stores on this device — `okr.json` (objectives and key results), `preferences.json` (period/sort
  view, language, theme, accent), `sync.json` (sync room and device name), `onboarding.json`
  (privacy consent) and a `manifest.json` with the format version, export time and app version. A
  toast confirms the download.

  The archive is a plain store-only zip written in the app (no new dependency) and named
  `okr-backup-YYYYMMDD-HHmm.zip` in UTC. It contains the sync room key, so the row warns to keep the
  file private; import is intentionally not part of this change. The privacy policy and help page
  describe the export in all three locales.

  `@ilovecode33/ui` also exports `ACCENT_STORAGE_KEY` next to the existing `THEME_STORAGE_KEY`, so a
  host can read the stored accent without hardcoding the key.

### Patch Changes

- @ilovecode33/ui-core@0.13.0
  - @ilovecode33/ui-tokens@0.13.0
  - @ilovecode33/ui-types@0.13.0

## 0.12.0

### Minor Changes

- 950d9a0: Share the pre-paint theme bootstrap so a dark page never flashes the light base.
  `@ilovecode33/ui` gains a React-free `./theme` subpath with `themeBootstrapScript()` — an inline
  head script that sets `data-theme`, the page background, `theme-color`, and the iOS standalone
  status-bar style before the first stylesheet renders — plus `applyThemeChrome()` and
  `useThemeChrome()` for later switches, and `THEME_STORAGE_KEY` as the single storage key.

  okr-web previously only set an inline background and never `data-theme`, so the token palette
  stayed light until React mounted (the white flash); blog and ui-landing each carried their own
  copy of the theme script. All three apps now inject the shared script from their Rsbuild config,
  and the per-app copies are gone.

### Patch Changes

- @ilovecode33/ui-core@0.12.0
  - @ilovecode33/ui-tokens@0.12.0
  - @ilovecode33/ui-types@0.12.0

## 0.11.0

### Minor Changes

- 20d5011: Grab the dock's pill from anywhere. A press anywhere on the floating navigation bar now
  positions the pill at the nearest slot under the finger before the same gesture continues as a
  drag, so moving the selection no longer needs a click first or a drag that starts on the active
  pill.

  `useSegmentPillDrag` gains `gestureOwner: 'internal' | 'external'` (default `internal`, so
  `Segmented` keeps its pill-only drag) and exposes `gesture.start/move/end`. `FloatingBar` accepts
  `axis`, `touchAction`, and `onGesture`, so the bar owns the single gesture while the pill rides
  it. The collapse toggle stops its press from reaching the drag surface, and `GestureSnapshot` now
  reports `pointerType` and `cancelled`.

### Patch Changes

- @ilovecode33/ui-core@0.11.0
  - @ilovecode33/ui-tokens@0.11.0
  - @ilovecode33/ui-types@0.11.0

## 0.10.0

### Minor Changes

- 478af18: Give the progress bar the translucent glass material. The track keeps the themed
  `--track` fill but gains the glass hairline highlight and backdrop blur, and the fill uses the
  heavier accent glass (`--seg-thumb-solid`, the same recipe as the Switch's on state) with an inset
  highlight and a soft halo, so the bar reads as one glass capsule instead of two opaque rectangles.
  Without `backdrop-filter` support the fill falls back to the plain accent. The public
  `data-ui="progress-track"` slot uses the same recipe, so in-app inline progress bars match the
  shared component.

### Patch Changes

- @ilovecode33/ui-core@0.10.0
  - @ilovecode33/ui-tokens@0.10.0
  - @ilovecode33/ui-types@0.10.0

## 0.9.0

### Minor Changes

- 61bbb75: Make the floating navigation bar deform like a `Deformable` surface, driven by the same
  drag that slides its pill. `useSegmentPillDrag` gains `deformTarget: 'pill' | 'surface'` (default
  `'pill'`, so `Segmented` keeps its pill-owned deformation): with `'surface'` the dock's
  `useDeform` style — lean, stretch/squash, press bloom — is applied to the outer `FloatingBar`
  surface through `surfaceStyle` and `glowPulse`, and the pill only slides. A press anywhere on the
  bar now starts the deformation (like the sync chip next to it), the pill drag still only starts on
  the selected item, the bar's translate is subtracted from the pill's inner shift so the pill
  tracks the finger, and the surface uses `touch-action: pan-y` and carries a transform only while
  dragging.

### Patch Changes

- @ilovecode33/ui-core@0.9.0
  - @ilovecode33/ui-tokens@0.9.0
  - @ilovecode33/ui-types@0.9.0

## 0.8.0

### Minor Changes

- 2643f8a: Confirm saves in My OKRs with a toast: saving an objective, a key-result value, or the
  profile name now shows a short success message that times out or can be dismissed. `Toast` gains
  an exit animation: it keeps its message while animating out, then unmounts and calls the new
  `onExited` prop (instantly under `prefers-reduced-motion`), so a host can sequence messages
  without overlap. `Toast` also accepts a `--toast-offset` custom property so a host with a floating
  bottom bar can lift it clear of the dock.

  The single-slot host now lives in the library instead of the app: `toastMachine` in
  `@ilovecode33/ui-core` (built on `@ilovecode33/state-machine`) owns the lifecycle
  `hidden → shown → leaving → hidden`, merge-by-message counting, and the newest-request-wins rule,
  with its types in `@ilovecode33/ui-types`. `useToast` in `@ilovecode33/ui` keeps the countdown and
  drives `Toast`, so an app only renders the toast and composes the optional repeat count. Identical
  messages merge into one toast with a `×N` count and restart the countdown; different messages
  replace the current toast after it leaves.

### Patch Changes

- Updated dependencies [2643f8a]
  - @ilovecode33/ui-core@0.8.0
  - @ilovecode33/ui-types@0.8.0
  - @ilovecode33/ui-tokens@0.8.0

## 0.7.0

### Minor Changes

- b8fbf27: Let the Stepper value be clicked to type a number directly (Enter or blur commits, Escape
  cancels), and update the generated component reference.

### Patch Changes

- Updated dependencies [b8fbf27]
  - @ilovecode33/ui-core@0.7.0
  - @ilovecode33/ui-tokens@0.7.0
  - @ilovecode33/ui-types@0.7.0

## 0.6.1

### Patch Changes

- a33230e: Auto-place custom Select menus upward when there is not enough room below, cap their
  height to the available space, and keep an open settings card above the floating dock so the
  language and theme dropdowns are fully visible on small screens.
- @ilovecode33/ui-core@0.6.1
  - @ilovecode33/ui-tokens@0.6.1
  - @ilovecode33/ui-types@0.6.1

## 0.6.0

### Minor Changes

- 1a1a04a: Adopt `zod` across `@ilovecode33/okr-shared`, `@ilovecode33/okr-web`, and
  `@ilovecode33/ui` to validate persisted, synced, and preference payloads and infer TypeScript
  types from schemas.

### Patch Changes

- @ilovecode33/ui-core@0.6.0
  - @ilovecode33/ui-tokens@0.6.0
  - @ilovecode33/ui-types@0.6.0

## 0.5.5

### Patch Changes

- ea3365c: Sync `DockNavigation`, `Segmented`, and `ThemeSwitcher` pill highlights with live drag
  position, remove sticky touch hover states and drag color lag, and center icon-only `okr-web` dock
  items.
- @ilovecode33/ui-core@0.5.5
  - @ilovecode33/ui-tokens@0.5.5
  - @ilovecode33/ui-types@0.5.5

## 0.5.4

### Patch Changes

- 017533b: Remove the decorative leading `✦` glyph from `AccentSwitcher` since each option already
  displays its color swatch.
- 017533b: Fix `DockNavigation` link dragging and post-release flicker:

  - Disable native HTML5 link dragging (`draggable={false}` and `dragstart` prevention) on
    `DockNavigation` anchor items so mouse-dragging switches routes instead of dragging the URL.
  - Hold an optimistic target seat in `useSegmentPillDrag` while a controlled host commits the new
    `value` (such as React Router's `startTransition`), preventing a 1-frame snap back to the start
    slot on release.

- 017533b: Prevent horizontal overflow inside `Sheet` bodies and form controls, keep `Stepper` sized
  to its content, and refine the `ObjectiveEditor` modal layout with grouped schedule fields,
  collapsible key result cards showing detailed summaries, and a sticky action bar.
- @ilovecode33/ui-core@0.5.4
  - @ilovecode33/ui-tokens@0.5.4
  - @ilovecode33/ui-types@0.5.4

## 0.5.3

### Patch Changes

- 112f6a7: Add direct objective editing from Current focus and document Bun startup plus
  repository-wide Markdown formatting and lint commands. Add touch dismissal and background scroll
  locking to mobile sheets.
- 112f6a7: Move `Sheet` lifecycle and drag-to-dismiss gestures to `createSheetMachine` in
  `@ilovecode33/ui-core`, scope entrance `@keyframes` to the one-shot `opening` phase so drag
  release never replays the entrance animation, document the state-machine/animation rules, and
  resolve `@ilovecode33/*` workspace packages from built `dist` in `okr-web`.
- @ilovecode33/ui-core@0.5.3
  - @ilovecode33/ui-tokens@0.5.3
  - @ilovecode33/ui-types@0.5.3

## 0.5.2

### Patch Changes

- 5f37fc8: Export the public callback and pill-hook types used by the UI API.
- 5f37fc8: Improve text control sizing, keyboard focus, and form hint announcements.
- 5f37fc8: Keep the dock navigation pill aligned with the active item when the dock wraps or
  scrolls.
- @ilovecode33/ui-core@0.5.2
  - @ilovecode33/ui-tokens@0.5.2
  - @ilovecode33/ui-types@0.5.2

## 0.5.1

### Patch Changes

- 1819c1d: Joining a sync room now merges with the local document instead of replacing it, so an
  empty or partial room can no longer wipe a device that already has objectives. Only a fresh
  install still holding the untouched sample data adopts the room. Select menus wrapped in a label
  (quick length, unit, period, sort, accent) now close after choosing an option instead of reopening
  through the label's activation behavior.
- @ilovecode33/ui-core@0.5.1
  - @ilovecode33/ui-tokens@0.5.1
  - @ilovecode33/ui-types@0.5.1

## 0.5.0

### Minor Changes

- 3711753: `DockNavigation` reuses the appearance switcher's `useSegmentPillDrag` engine: a sliding
  accent pill sits behind the active item, dragging it follows the pointer with the same damping and
  settles onto the nearest item, and releasing selects that item. Clicking another item still slides
  the pill there. The active item is marked in both the expanded and collapsed layouts.

### Patch Changes

- @ilovecode33/ui-core@0.5.0
  - @ilovecode33/ui-tokens@0.5.0
  - @ilovecode33/ui-types@0.5.0

## 0.4.0

### Minor Changes

- 95ae1f6: Add `@ilovecode33/state-machine`, a minimal typed state machine (states, events, guards,
  actions; no interpreter, timers, or runtime dependencies), and move press handling onto it.
  `ui-core` exposes `createGestureMachine` (`idle → pressing → armed → dragging`) with long-press
  and scroll-handoff guards; `useDeform`/`Deformable` drive it from pointer events and report
  `onGesture` snapshots. `Select` and `Switch` consume those snapshots instead of keeping their own
  long-press timers, document listeners, pointer capture, and click suppression. The Switch arms
  after 250ms (the Select keeps 450ms), and `Field` captions no longer activate a Select or Switch
  inside them when clicked.
- 95ae1f6: Build the library in bundleless (transform) mode so each component's CSS Module import is
  preserved for consumers. The aggregate `index.css` export is removed, and `UIFoundation` now loads
  the global `styles.css` (tokens + base) internally; apps no longer import it themselves.
- 95ae1f6: Add English-default `closeLabel`, `decreaseLabel`, and `increaseLabel` props to Sheet and
  Stepper so consuming apps can localize their accessibility labels.
- 95ae1f6: Require a 450ms touch hold before drag gestures arm on Select and Switch, so swiping the
  page over a control scrolls it instead of opening the menu or flipping the switch. Before the
  hold, movement past 8px cancels the press; mouse drags, taps, and keyboard activation are
  unchanged. `Deformable` and `useDeform` accept `longPressMs` for the same behavior.

### Patch Changes

- Updated dependencies [95ae1f6]
- Updated dependencies [95ae1f6]
  - @ilovecode33/ui-core@0.4.0
  - @ilovecode33/ui-tokens@0.4.0
  - @ilovecode33/ui-types@0.4.0

## 0.3.2

### Patch Changes

- a6d7829: Keep the DockNavigation content locked to its target layout width during the
  expand/collapse morph, so the wrapped row count no longer cascades (for example 3 rows → 2 → 1)
  and the height no longer rises before settling to a single row.
- 73ae073: Refresh README.md for every workspace with concise, current summaries and verified
  documentation links.
- a6d7829: Extract the Segmented pill drag engine into a reusable `useSegmentPillDrag` hook (with a
  tunable `feel` for snap radius, dead zone, breakaway and magnet) and reuse it in the theme
  switcher, so the appearance control gets the same weighted drag and rebound-free settle with a
  smaller snap zone suited to its 44px icons. The theme pill uses the accent-tinted glass fill,
  stroke and halo so the selected option is clearly visible in both light and dark themes.
- 430d577: Move the whole Segmented pill surface onto the inner drag layer so the damped pill, glow
  and spotlight track the pointer together without stacking across repeated drags.
- 2295ad4: Hard-clamp Segmented drags at the end slots and skip the settle animation when an
  end-clamped release keeps the same selection, removing the endpoint rebound.
- a6d7829: Re-base the Segmented settle animation against the new slot seat. Releasing a drag at the
  last boundary no longer throws the pill off-screen and springs it back: the inner offset is now
  computed so the pill stays exactly where the pointer left it while the outer seat snaps to the
  target, and mid-slot releases still glide smoothly into place.
- c85cbdf: Give the Segmented thumb a weighted drag: heavy breakaway at the start of a drag, smooth
  1:1 tracking once the pointer leaves the slot, a light magnet on entry, rubber-band resistance at
  the ends, and a spring settle window after release.
- a6d7829: Let the Select menu be chosen by dragging: sliding the pointer over options highlights
  the option under it, and releasing applies that option and closes the menu — including when the
  gesture starts on the trigger, so press-drag-release selects in one motion. Once the menu is open
  its drop side is locked, so a later opposite drag cannot flip it.
- 851dfe1: Detect drag direction intent on Select: horizontal-dominant drags no longer open or flip
  the dropdown.
- 5f303cc: Open Select by dragging vertically: drag up opens the menu above the trigger, drag down
  opens it below, with click suppression after a drag and matching keyboard directions.
- a6d7829: Add drag-to-toggle to Switch: the knob follows the pointer, previews the destination
  track colour, and commits the side it lands on when released. The knob stretch peaks halfway and
  rounds back to a circle at each seat, so it only deforms while crossing the middle. Sub-threshold
  presses and plain clicks still toggle, and the synthetic click after a drag is suppressed so it
  cannot double-toggle. The on track now uses the same accent glass as the pill
  (`--seg-thumb-solid`), so it no longer looks darker by compositing against the page background.
- Updated dependencies [73ae073]
  - @ilovecode33/ui-core@0.3.2
  - @ilovecode33/ui-tokens@0.3.2
  - @ilovecode33/ui-types@0.3.2

## 0.3.1

### Patch Changes

- Colocate structural snapshots with each component spec and document every component, hook and
  portable contract.
- @ilovecode33/ui-core@0.3.1
  - @ilovecode33/ui-tokens@0.3.1
  - @ilovecode33/ui-types@0.3.1

All notable changes to `@ilovecode33/ui` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- Component snapshots now live in each component's own `<Component>.spec.tsx` instead of one central
  suite. Rstest writes one `__snapshots__/<Component>.spec.tsx.snap` per component via the shared
  `src/test-utils/snapshot.ts` helper; every component keeps exactly one structural snapshot.

## [0.3.0] - 2026-11-26

### Changed

- `@ilovecode33/ui`, `@ilovecode33/ui-core`, `@ilovecode33/ui-tokens` and `@ilovecode33/ui-types`
  now ship at the same version (`0.3.0`), so the UI family can be upgraded as one unit.
- **Breaking:** all CSS custom properties, including derived recipes (icon sizes, glow timings,
  segmented/button halo mixes, background gradient), are now generated by `@ilovecode33/ui-tokens`,
  which also exposes `@ilovecode33/ui-tokens/styles.css`. `ui/styles.css` imports the generated
  sheet; the published `dist/styles.css` inlines it at build time. Consumers that hand-maintained a
  copy of the token block should switch to the generated stylesheet.

### Added

- JSDoc for every public component, hook and portable contract. Complex algorithms — drag resistance
  and gesture state, selection/keyboard reducers, Photo Wall geometry and lighting solves, and the
  token generators — now state their inputs, outputs and non-obvious invariants explicitly.
- Structural Rstest snapshots for every component in `src/components/component-snapshots.spec.tsx`,
  covering roles, ARIA, `data-ui` slots and CSS Module classes. Generated ids and persisted provider
  state are normalized so unrelated renders do not churn the snapshots.
- Stable `data-ui` slots for every public styling hook (`data-ui="row"`,
  `data-ui="stack stack--md"`, `data-ui="console-topbar"`, …). The rules live in `styles.css` as
  `[data-ui~='...']` selectors, so attribute selectors are never hashed and consumers no longer need
  a class-name mapper.

### Removed

- **Breaking:** the public `cn()` export and the CSS Module lookup table in `src/styles/index.ts`.
  Consumers must replace `cn('ui-row')` with `data-ui="row"`; app-local class names stay in
  `className`.

## [0.2.0] - 2026-11-25

### Added

- `DockNavigation` active-item easing: the collapsed dock keeps the active item centered and now
  animates it into place when the selection changes, using the `--dock-scroll-dur` token. Reduced
  motion snaps immediately.
- A press-point liquid-glass bloom in the motion layer, driven by `useDeform()` and its `--glow-*`
  variables. It stays behind content, never takes focus, and is disabled under reduced motion.
- Glass interaction states for `Button` and `Segmented`: a tinted fill with a two-layer hover/active
  halo that eases in and out. The primary variant has a stronger accent fill so it remains visually
  dominant, and destructive buttons use the danger hue with the same glow treatment.
- `Segmented` drag and snap: the selected block is the drag surface, can be dragged freely, and
  snaps to the nearest slot on release. Clicking or using the keyboard slides the pill without a
  delayed highlight.
- Clipping-safe button halos via CSS Anchor Positioning: a portalled button is tethered to a
  transparent placeholder so its glow cannot be cut off by `Card`, scroll containers, or `Sheet`
  bodies. Requires a browser with anchor positioning support; unsupported browsers are intentionally
  not handled.
- `lucide-react` icons throughout the library — the theme switcher (`Monitor`/`Sun`/`Moon`),
  floating toggle (`ChevronUp`/`ChevronDown`), banners and status stats
  (`Check`/`X`/`Info`/`Minus`), and photo-grid selection (`Check`).
- New design tokens: `--icon-sm`, `--icon-md`, `--icon-lg` for icon sizing and `--z-portal` to raise
  portalled buttons above overlay stacks.

### Changed

- Repeated CSS recipes were consolidated into native custom properties instead of duplicated
  declarations.
- Added `lucide-react` as a runtime dependency. Icons were previously raw Unicode characters whose
  glyphs varied by platform font; tree-shaking keeps only the icons actually imported.

### Fixed

- Button hover glow is visible in both light and dark themes and no longer flashes when a slot is
  activated under a stationary pointer.
- The selected `Segmented` pill stays highlighted after a click; the delayed bloom on activation was
  removed.
- `Card` uses `overflow: clip` with `overflow-clip-margin` so button halos are not clipped.
- Portalled buttons sit above overlay stacks, so their glow is not hidden behind a `Sheet`.
- A drag beyond the click threshold, or a release outside the control, no longer fires the control's
  click handler.

## [0.1.0] - 2026-11-21

### Added

- Initial release of the adaptive React component library and its localized component gallery.
- Foundation, forms, feedback, media, navigation, floating surfaces, theme/accent switchers, and
  reduced-motion-aware deformation helpers, built on `ui-core` contracts and `ui-tokens` design
  tokens.
- `DockNavigation`, a reusable right-aligned floating dock with a collapsed state.
