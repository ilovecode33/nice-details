# Release exit criteria

Scope: Project-wide: every app and package before release or merge.

- [ ] `bunx turbo run typecheck build test` is green across affected workspaces (or the whole
      monorepo).
- [ ] Every affected UI view (and `apps/ui-landing` when shared UI changes) has been checked at
      **375px (phone)** and **1280px (desktop)** with no horizontal overflow.
- [ ] Tab through the page: order is correct, focus ring is visible, no trapped focus.
- [ ] Switch between light / dark / system: no flashing or wrong tokens.
- [ ] Check all supported accent colors for sufficient text contrast.
- [ ] With `prefers-reduced-motion` enabled, decorative and non-essential animations stop.
- [ ] Measure the main touch targets in the browser inspector (≥ 44px).
- [ ] Expected build artifacts (`dist/` bundles, declarations, and stylesheets) are produced
      cleanly.
- [ ] Breaking changes and user-visible updates are recorded in the matching `.changeset/*.md` and
      changelog.
