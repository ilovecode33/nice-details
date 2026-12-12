# @ilovecode33/repo-rules

## 0.2.3

### Patch Changes

- 94f29ff: Add a `pre-commit` git hook that auto-formats staged files with Oxfmt (and restages
  them), so `check:format` can no longer fail CI on formatting alone; `pre-push` additionally
  re-runs the fast format/lint/markdown gates locally (full tests/e2e stay in CI). A new
  `precommit-format-hook` rule in the workspace-conventions checkpoint guarantees the hook file
  stays present and Oxfmt-based.

## 0.2.2

### Patch Changes

- 74ec639: Require every PR to carry a maintained entries comment: add
  `.github/pull_request_template.md` (with the `Entries in this PR (maintained)` section plus
  linking/verification prompts), document the post-and-maintain protocol in the issues workflow
  (`09-issues-workflow.md`), git workflow, and `AGENTS.md`, and enforce the template's existence and
  required markers with a new `pr-template` checkpoint in `check:rules`.
- 2ab27cb: Add the "written rules are expensive" principle (poteto pyramid) as
  `04-written-rules-are-expensive.md` in ai-rules: classify every new rule as executable-first
  (checkpoint/test/lint/template), with prose reserved for rationale and judgment, plus an audited
  inventory of current executable coverage. The first newly converted invariant is the
  `issue-templates` checkpoint, which enforces the issues-workflow forms (feature/bug/todo templates
  applying their `type:*` labels, blank issues disabled) in `check:rules`.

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
