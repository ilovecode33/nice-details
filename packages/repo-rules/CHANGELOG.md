# @ilovecode33/repo-rules

## 0.2.1

### Patch Changes

- aef6e1b: Add the design-system `Link` component: theme-accent styling from tokens, 2px accent
  focus ring, optional leading icon, and `external` mode (new tab + `rel="noopener noreferrer"` +
  suffix arrow icon + screen-reader suffix). Wired into the landing component gallery (Navigation
  group, live example) and migrated every raw `<a>` in UI-based apps to it (auth-gatekeeper,
  cat-gallery, dev-dashboard, image-gallery). Every web app that lacked one now ships
  `favicon.svg` + `favicon.ico` in `public/`, linked from `index.html` (blog, cat-gallery,
  dev-dashboard, editor, image-gallery, ui-landing). The frontend conventions now require both,
  enforced by `check:rules` (`raw-anchor`, `favicon-missing` in the workspace-conventions
  checkpoint).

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
