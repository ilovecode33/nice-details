# Task graphs and parallel waves

Scope: Every multi-step task executed by a developer or an AI agent in this repository — local
verification scripts, CI workflows, Turborepo pipelines, and agent execution plans alike.

## 1. Purpose

Schedule work by its dependency graph, not by the order steps happen to be written down. Success
means the wall-clock time of a task is bounded by its longest dependency chain, and every remaining
serial step can say why it must wait. Failure is a hidden total order: steps queued behind each
other for no reason anyone can name.

## 2. Invariants

1. **Every serial edge cites a justification.** Ordering B after A is a claim. Classify the claim
   using §3; an edge in none of the four categories is a scheduling bug, and the fix is to put A and
   B in the same parallel wave, not to document the queue.
2. **The critical path is the budget.** Wall-clock time cannot go below the longest chain of
   justified edges. Optimize that chain first — split it, cache it, shrink it. Speeding up a node
   off the critical path changes nothing anyone waits for.
3. **Shared mutable state serializes; frozen inputs do not.** Read-only work on a snapshot nobody
   writes during the wave is parallel-safe by construction. Work that reads state another parallel
   node writes — same file, same `dist/`, same port, same git index — needs a serial edge or
   isolation (worktree, separate output). "Probably fine" is not an isolation.
4. **Fail-fast is priority, not dependency.** Running a cheap, high-signal check first so an
   expensive node is skipped on failure is an economic scheduling choice. It does not make the later
   node depend on the earlier one's output, and it should be expressed as priority within a wave (or
   a serialized pipeline stage whose cost is the point), never mistaken for a data edge.
5. **Plan the skeleton, expand the rest.** Static structure (nodes, justified edges, waves) is
   planned before execution. Conditional and failure-driven work — affected-package pruning, repair
   loops — cannot be fully preplanned; preplan the expansion rule instead ("rerun only the failed
   subgraph and its dependents"), and expand it when results arrive.
6. **Decidable questions are measured, not deferred.** If the available tools can answer a question
   empirically — CI step timings from `gh`, a local command's duration, a `bunx cf … --dry-run` —
   the agent measures and decides inside its own authority instead of handing the question back. The
   worked example is the CI split verdict in §5: measured first, decided second, deferred never.
   Escalation is reserved for permission boundaries (destructive, irreversible, or externally
   visible actions), missing credentials, and genuine preference trade-offs — and then the agent
   brings the measured options, not an open-ended ask. "We could measure this later" is a scheduling
   decision to stay serial, and like every serial edge it needs its justification stated.

## 3. Edge taxonomy

| Category       | Test                                           | Repository examples                                                                                                                                                 | Scheduling                                                              |
| -------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Data           | B consumes an artifact A produces              | `^build` before `typecheck`/`test`; ui-landing `generate` before its `build`/`typecheck`; `coverage:check` after collection; `cf build && grep -q` bundle assertion | Serial edge, mandatory                                                  |
| Control        | B exists, or is skipped, based on A's result   | `is-affected` gating cat-gallery/e2e steps; the `e2e` aggregator `needs` (reports the matrix result as the required check, runs no work itself)                     | Conditional node; aggregator is a sink, not a stage                     |
| Shared-state   | A and B touch the same mutable state           | `changeset version && bun run format` (format the files versioning just rewrote); git staging and commit; two agents editing one file                               | Serial edge, or isolate state and parallelize                           |
| Fail-fast cost | B is expensive and usually wasted when A fails | cheap lint before a full typecheck in a pipeline stage                                                                                                              | Priority ordering; total-order only while the skipped cost justifies it |

An edge that passes none of these tests — "lint, then markdown, then rules, because the script was
written that way" — is parallelizable work wearing a serial costume.

## 4. Planning procedure

For any task with more than a trivial number of steps, write the graph down before executing it.
Each node records: id, goal, input, output, whether it mutates shared state, and its justified edges
with categories from §3. Then:

1. Compute the waves (topological levels) and the critical path. Execution proceeds wave by wave;
   nodes inside a wave run concurrently.
2. Check the trivial-task threshold: below roughly three nodes, or when expected savings are smaller
   than the planning cost, skip the graph and just run the steps. A graph nobody reads is overhead,
   not rigor.
3. Freeze the snapshot for verification waves. No edits while read-only checks run against the tree,
   or every result describes a tree that no longer exists.
4. On failure, rerun only the failed node, its dependents, and the repair loop that fixes it.
   Unaffected branches of the graph do not rerun.
5. Keep shared-state finalization (changeset, commit, release mutation) as an explicit serial tail
   wave. It looks parallelizable right up until two nodes write the same index.

The standard agent wave shape in this repository: explore (read-only, parallel) → implement
(parallel only across disjoint files) → verify (read-only, frozen, parallel) → repair (failed
subgraph only) → finalize (serial).

## 5. Where the graphs already live

- **Turborepo** owns the build graph. Root tasks declare `^build`; package `turbo.json` files extend
  them. An override that redeclares `dependsOn` without `^build` drops the inherited edge — the
  checker treats that as an invariant violation, not a style preference.
- **Root scripts** are verification entrypoints. Independent checks run as one wave through
  [`scripts/run-parallel.ts`](../../../scripts/run-parallel.ts) (`lint`, `check:md`). The surviving
  `&&` chains are allowlisted with their §3 category in `check-repo-rules.ts`.
- **CI jobs** are the parallel layer of the workflow graph: `verify`, `cat-gallery-worker`, and
  `e2e-suite` stay independent (no `needs` between verification jobs), and `e2e` only aggregates.
  Steps inside a single job are a setup pipeline (checkout → install → run); splitting steps into
  jobs to parallelize them duplicates setup cost per job, so that split is a measured trade-off, not
  a default — see invariant 2: measure the critical path before restructuring it. Measured verdict
  (2026-12-12, per-step timings from the last 25 successful CI runs via
  `gh api repos/<owner>/<repo>/actions/runs/<id>/jobs`): the `verify` job's median wall time is
  ~21s, of which per-job setup (checkout, Bun, Node, cache restore, install) is ~10s and the four
  steps a split would parallelize (formatting/Markdown, code lint, repo rules, changesets) total ~1s
  at the median. Duplicating setup into extra jobs therefore saves at most ~1s before the
  aggregator's own cost — a net loss — and `verify` is not even on the CI critical path:
  `cat-gallery-worker`'s median ~32s bounds the workflow wall time regardless. Conclusion: **do not
  split `verify`**; revisit only if `verify`'s median approaches the longest job or setup cost drops
  enough that the moved steps exceed one setup. If CI wall time ever needs work, the measured
  targets are the longest job and the cache-restore step, not check-step fan-out.
- **Workspace build scripts** (`cf build && grep …, generate && vite`) are data pipelines; their
  `&&` edges are reviewed against §3, not machine-checked, because a package-local pipeline is where
  data edges legitimately concentrate.

## 6. When not to parallelize

- Two nodes edit the same file or share an un-isolated output directory.
- Each node's setup cost (checkout, install, cache restore) rivals the work itself; the wave saves
  the critical path and spends more total runner time than it returns.
- Output must stay deterministic for debugging — interleaved parallel logs that cannot be replayed
  stage by stage cost more than they save.
- Fail-fast economics dominate: an expensive node behind a cheap gate that fails often should stay
  gated, per invariant 4.
- The graph itself is the risk: a wrongly deleted edge produces flaky, order-dependent failures that
  are harder to diagnose than the serial slowness ever was. Edge removal needs the same evidence as
  edge addition.

## 7. Triage

- **Must** (machine-enforced by `bun run check:rules`, which CI runs): merged Turborepo graphs have
  no dangling `dependsOn` targets, no same-package cycles, and keep `^build` on `build`,
  `typecheck`, `test`, and `dev` (`task-graph-*`); root `package.json` `&&` chains are allowlisted
  with a stated §3 justification, and stale allowlist entries fail (`serial-script-chain`,
  `serial-script-allowlist`); CI verification jobs declare no `needs` except the allowlisted
  aggregators, and every `needs` resolves (`ci-job-serialization`); every document in this workspace
  is linked from the index and every index link resolves (`ai-rules-index`).
- **Should** (reviewed, measured): parallelize independent sub-checks inside workspace scripts (e.g.
  the two `tsc` invocations) when they stop being trivial.
- **Won't** (measured, with revisit triggers): splitting the CI `verify` job's steps into parallel
  jobs — measured net-negative on 2026-12-12 (§5); reopen only when `verify`'s wall time approaches
  the longest CI job or per-job setup drops below the moved steps' total.
- **Won't** (deliberately not machine-enforced): an agent's internal plan shape and intra-job step
  parallelism as a lint rule. Neither is mechanically decidable — the first lives in a conversation,
  the second is an economics trade-off owned by the workflow author and decided by measurement
  (invariant 6), not by a brittle parser pretending otherwise. Both are governed by §2–§4 at review
  time.

---

See also: [06 · Infrastructure toolchain](06-infrastructure-toolchain.md),
[07 · Caching and remote cache](07-caching-and-remote-cache.md),
[05 · Code design and review](../03-architecture/05-code-design-review.md). Executable invariants:
[`scripts/check-repo-rules.ts`](../../../scripts/check-repo-rules.ts), wave executor:
[`scripts/run-parallel.ts`](../../../scripts/run-parallel.ts).
