---
---

Run every workspace's specs with `bun test` instead of Rstest. `scripts/bun-test-preload.ts`
installs happy-dom, fake-indexeddb, the Jest-DOM matchers, `stubGlobal`, and a CSS Modules loader
that keeps readable class names; each package's `test` script preloads it, the specs import
`bun:test` (with `mock`/`spyOn`/`jest` helpers), snapshots are regenerated in Bun's format, and
`scripts/check-coverage.ts` now reads lcov (lines/statements and functions; Bun reports no branch
count) with a refreshed baseline. Test-only change: no package release.
