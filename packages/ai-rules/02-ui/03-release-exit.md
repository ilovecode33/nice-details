# Release exit criteria

Scope: Project-wide: every app and package before release or merge.

- [ ] `bunx turbo run typecheck build test` is green across affected workspaces (or the whole
      monorepo).
- [ ] `bun run test:coverage` is green: no workspace or system total falls below the floors in
      [`coverage-baseline.json`](../../../coverage-baseline.json).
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

## Unit-test coverage baseline

Coverage is a regression gate, not a target to game. `bun run test:coverage` runs every workspace
test task with lcov output (`--coverage --coverage-reporter=lcov`), reads each workspace's
`coverage/lcov.info`, and then runs
[`scripts/check-coverage.ts`](../../../scripts/check-coverage.ts). The check compares statement,
branch, function, and line percentages with the floored values in
[`coverage-baseline.json`](../../../coverage-baseline.json), per workspace and for the system total.
CI runs the two halves of that command as separate steps in the required `test` job
(`Build and run workspace tests with coverage` and `Enforce coverage baseline`), so a drop below any
floor fails the required check and blocks the merge.

- Adding tests that raise coverage is welcome and needs no baseline change.
- To lower a floor after a deliberate change, regenerate the whole file with
  `bun run coverage:update` (using reports from the last coverage run) and review the diff. Do not
  edit the baseline by hand.
- A workspace that reports coverage but has no baseline entry, or a baseline entry with no report,
  also fails the check. Add new tested workspaces and update the baseline in the same commit.
- Reports are generated output and stay gitignored; only the baseline file is committed.
