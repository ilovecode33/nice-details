---
---

Run every workspace's specs with `bun test` instead of Rstest. `scripts/bun-test-preload.ts`
installs happy-dom, fake-indexeddb, the Jest-DOM matchers, `stubGlobal`, and a CSS Modules loader
that keeps readable class names; each package's `test` script preloads it, the specs import
`bun:test` (with `mock`/`spyOn`/`jest` helpers), snapshots are regenerated in Bun's format, and
`scripts/check-coverage.ts` now reads lcov (lines/statements and functions; Bun reports no branch
count) with a refreshed baseline. Test-only change: no package release.

Also pins the toolchain to Bun **1.4.5** (`devEngines`, every workflow's `setup-bun`, and the
READMEs), which is the version the migration was verified against.
