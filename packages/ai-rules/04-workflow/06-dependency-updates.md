# External dependency updates

Scope: updating npm `dependencies`, `devDependencies`, `peerDependencies`, and toolchain versions
across the root `package.json`, `apps/*`, `packages/*`, and `.github/workflows/*`.

## 1. Inspect and plan

- Check outdated packages recursively across every workspace with `bun outdated -r` before changing
  any manifest.
- Review release notes and migration guides for major bumps (`react`, `typescript`, `zod`, `marked`,
  `lexical`, `turbo`, `@playwright/test`, `wrangler`, `bun`).
- Keep runtime dependencies minimal: do not add new runtime dependencies to shared libraries under
  `packages/*` without explaining why in the PR or an issue (see [`AGENTS.md`](../../../AGENTS.md)).

## 2. Keep versions aligned across the monorepo

- Align shared dependencies (`react`, `react-dom`, `@types/react`, `@types/react-dom`, `typescript`,
  `happy-dom`, `@testing-library/*`, `zod`, `lucide-react`, `@types/bun`) to the same version range
  in the root `package.json` and every workspace that declares them.
- When bumping **Bun**:
  - Update `devEngines.packageManager.version` in the root `package.json`.
  - Update `bun-version` in every `oven-sh/setup-bun` step across `.github/workflows/*.yml`.
  - Update Bun version references in workspace READMEs.
- When bumping **`@playwright/test`**:
  - Verify `bunx playwright install --with-deps chromium` and `bun run test:e2e` work locally so the
    `e2e` job in [`.github/workflows/ci.yml`](../../../.github/workflows/ci.yml) stays green.
- Prefer one focused PR per logical group (toolchain, React/UI, testing, or individual major
  upgrades) so regressions are easy to bisect and revert.

## 3. Lockfile, changesets, and open-source notices

- Update `package.json` versions (or run `bun update`), then run `bun install` to regenerate
  `bun.lock`; never hand-edit `bun.lock`. Verify `bun install --frozen-lockfile` succeeds.
- Add a matching `.changeset/*.md` entry per [`02-changesets.md`](02-changesets.md):
  - Use `patch` for compatible dependency bumps in published/private workspaces.
  - Use `minor` or `major` if `peerDependencies` or public behavior changes.
  - Use an empty changeset (`bun run changeset -- --empty`) if only the root `package.json`,
    `bun.lock`, or CI workflows changed.
- If a runtime or build dependency is added, removed, or replaced, update the open-source notices in
  `apps/okr-web/src/documents/{en,zh-TW,de}/open-source.ts` per
  [`05-user-facing-documents.md`](05-user-facing-documents.md).

## 4. Verification before merging

Run all checks with `--force` so Turborepo does not replay stale build or test caches against the
previous lockfile:

```bash
bun run format && bun run check:md
bunx turbo run typecheck build test --force
bun run test:coverage
bun run test:e2e
```

Also verify `bun run check:changesets` on the topic branch (never push directly to `main`, per
[`01-git-workflow.md`](01-git-workflow.md)) and merge only after `verify`, `e2e`, and all preview
checks pass.

---

See also: [rule index](../README.md), [`01-git-workflow.md`](01-git-workflow.md),
[`02-changesets.md`](02-changesets.md),
[`05-user-facing-documents.md`](05-user-facing-documents.md).
