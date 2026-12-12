# @ilovecode33/repo-rules

## 0.2.0

### Minor Changes

- a8029e9: Extract the repository rule checker from the monolithic `scripts/check-repo-rules.ts`
  script into the new `@ilovecode33/repo-rules` library package. The ten checkpoints (including the
  task-graph, `vite-public-env-define`, and `lighthouse-coverage` invariants) are now individually
  selectable via `RepoCheckOptions` or the CLI (`--only`/`--skip`), default to all enabled, and fail
  loudly on unknown ids. Turbo's new `check:rules` task builds the library and runs it, so
  `bun run check:rules` remains the single entrypoint; the library ships with colocated specs
  covering checkpoint selection, fixture-based violations, and a per-checkpoint pass over this
  repository.
