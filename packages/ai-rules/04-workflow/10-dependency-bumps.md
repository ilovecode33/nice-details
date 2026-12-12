# Dependency bumps — monthly SOP and log

Scope: npm dependencies (`bun.lock`, every workspace `package.json`) and, separately, the Rust
workspace in `apps/image-gallery-api`. Dependencies drift monthly; this SOP makes the bump a
routine, verifiable PR instead of an archaeological dig, and the log below records when each bump
happened and what it covered.

**Cadence: monthly.** `.github/workflows/deps-monthly.yml` runs `bun outdated` on the 1st of each
month (and on demand via `workflow_dispatch`) and opens a `type:chore` + `area:infra` issue when
anything is outdated. Pick that issue up through the normal flow in
[`09-issues-workflow.md`](09-issues-workflow.md) (`status:ongoing` while working), branch
`chore/deps-<yyyy-mm>`, bump by tier below, and append a log row in the same PR.

## Bump tiers (never bulk-bump majors)

`bun outdated` reports three columns — _Current_, _Update_ (latest allowed by the declared range),
and _Latest_ (newest published). The gap between the last two decides the tier:

1. **In-range updates** (`Update` < _Latest_ is fine, bump to _Update_): `bun update` at the root
   refreshes the lockfile and the declared ranges to the newest versions the existing ranges allow.
   Safe to take monthly in one PR. Caveat: exact pins (no caret) do not move — align them to
   `^<latest>` manually, or duplicate installs of the same package appear and their types can clash
   (learned with `auth-gatekeeper`'s pinned Vite in the 2026-12 bump).
2. **Range widening within a release line** (`Update` == _Current_ but _Latest_ is newer, e.g.
   `oxfmt ^0.81.0` with 0.82.0 published): bump the range explicitly per package —
   `bun update <pkg>@latest` — after skimming that package's changelog (0.x minors can break). Still
   monthly-sized, still one PR, but the diff must be read, not rubber-stamped.
3. **Major upgrades** (_Latest_ crosses a major boundary): **never** in the monthly PR. One major
   per PR (per ecosystem: Vite, React, TypeScript, tsdown, …) with migration notes, so a breakage
   has exactly one suspect. The monthly issue names these; file/convert each into its own issue.

Rust dependencies are out of `bun`'s reach: check `cargo update --dry-run` in
`apps/image-gallery-api` during the same monthly pass and bump in the same PR only if the diff is
lockfile-only and tests pass; source-affecting Rust upgrades follow tier 3.

## Procedure

```bash
bun outdated                       # tier inventory (Update vs Latest columns)
bun update                         # tier 1: in-range latest everywhere
bun update <pkg>@latest            # tier 2: per-package range widening (read its changelog first)
bun install --frozen-lockfile      # lockfile/package.json consistency
bun run format && bun run lint:code && bun run check:md && bun run check:rules
bunx turbo run typecheck build test
bun run test:coverage:collect && bun run coverage:check   # toolchain bumps can move coverage
```

Then: commit `chore(deps): monthly bump <yyyy-mm> (tier 1 + tier 2: <pkgs>)`, open the PR with the
maintained entries comment (every changed dependency group listed), and append a log row.
Changesets: a bump touching a **published library's runtime dependencies** carries a `patch`
changeset per affected workspace; root dev-tooling-only bumps need none (say so in the PR body).

Rollback is one revert: lockfile + ranges move together in a single commit, so
`git revert <merge-commit>` restores the exact previous tree.

## Bump log

Append one row per bump PR (date, PR, tiers covered, verification result). Newest first.

| Date       | PR / commit                              | Scope                                                                                                                                                                                                                                                                                                                                                                                             | Result           |
| ---------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| 2026-12-12 | Monthly bump (`chore/deps-monthly-bump`) | Tier 1: `@changesets/cli` 3.2.0, `@playwright/test` 1.66.0, `@tsdown/css`/`tsdown` 0.23.10, `@vitejs/plugin-react` 6.3.1, `fake-indexeddb` 6.2.9, `oxlint` 1.97.0, `turbo` 2.11.14, `vite` 8.4.2; Tier 2: `oxfmt` ^0.81.0 → ^0.82.0; `auth-gatekeeper` exact pins aligned to `^8.4.2`/`^6.3.1`; DockNavigation ref destructure for oxlint 1.97 immutability rule. `bun outdated` clean afterwards | Full gates green |
| 2026-12-11 | `a97e408`                                | `@simplewebauthn/server` → ^14.2.0 (`auth-passkey`)                                                                                                                                                                                                                                                                                                                                               | —                |
| 2026-12-02 | #116                                     | Toolchain convergence: Vite 8, tsdown, Vitest, Oxlint, Oxfmt (previous major alignment)                                                                                                                                                                                                                                                                                                           | —                |
