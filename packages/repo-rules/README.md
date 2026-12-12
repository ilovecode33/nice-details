# @ilovecode33/repo-rules

Executable repository invariants previously living in the monolithic `scripts/check-repo-rules.ts`,
extracted into a library so checkpoints are individually selectable, unit-testable, and reusable by
any consumer.

## Usage

```bash
# All checkpoints (default) via Turbo — builds this package first:
bun run check:rules            # turbo run check:rules

# Select a subset (note the double `--`: bun consumes the first one, Turbo
# needs the second before forwarding args to the task):
bun run check:rules -- -- --only=turbo-graph,ci-job-graph
bun run check:rules -- -- --skip=ai-rules-index
# equivalently: bunx turbo run check:rules -- --skip=ai-rules-index
```

Programmatic use:

```ts
import { runRepoChecks } from "@ilovecode33/repo-rules";

const violations = runRepoChecks({
  root: "/path/to/repo", // default: enclosing repository root
  checks: { "turbo-graph": true, "ci-job-graph": true, "ai-rules-index": false },
});
```

`checks` is a per-checkpoint toggle map; omitted entries default to `true` (every checkpoint on).
Unknown ids throw, so a typo cannot silently skip a check. The CLI (`dist/cli.js`, invoked by the
Turbo `check:rules` task) accepts `--root=`, `--only=`, and `--skip=` (mutually exclusive) and exits
1 when violations exist, 2 on usage errors.

## Checkpoints

| Id                      | Covers                                                                                                                             |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `design-copy`           | No design-principle copy in app source                                                                                             |
| `mobile-css`            | No desktop-first `@media (max-width)` in CSS Modules                                                                               |
| `css-modules`           | CSS Modules only, colocated files, no orphan stylesheets                                                                           |
| `ui-library`            | UI component/hook specs and exports, ui-types boundary, no i18n deps                                                               |
| `workspace-conventions` | Workspace scope/naming, Vite & tsconfig & tsdown conventions, `vite-public-env-define`                                             |
| `caching-workflows`     | Turbo cache/outputs invariants, CDN headers, deploy workflow shape, `lighthouse-coverage`, `lighthouse-mock-seed`                  |
| `turbo-graph`           | Merged Turborepo graph: no dangling `dependsOn`, no cycles, `^build` preserved                                                     |
| `script-chains`         | Root `&&` script chains allowlisted with justification; stale entries fail                                                         |
| `ci-job-graph`          | CI verification jobs stay parallel; only aggregators may `needs`                                                                   |
| `ai-rules-index`        | Every ai-rules document indexed, every index link resolves                                                                         |
| `logging-telemetry`     | Browser apps wire `src/telemetry.ts` (logger+telemetry); Workers log via `createServerLogger`; libraries must not depend on either |

## Adding a checkpoint

1. Add a module under `src/checkpoints/` exporting a `Checkpoint` (`(ctx: CheckContext) => void`,
   reporting via `ctx.fail(rule, detail)`).
2. Register its id in `CheckpointId`/`CHECKPOINT_IDS` (`src/types.ts`) and in `CHECKPOINTS`
   (`src/run-checks.ts`). The real-repository smoke spec in `src/run-checks.spec.ts` will then cover
   it automatically.
3. Document the invariant in the owning rule document under `packages/ai-rules/` and add a changeset
   for this package.
