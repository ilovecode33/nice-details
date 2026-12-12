# Git workflow — never push directly to `main`

Scope: every developer and AI agent in this repository, for every change.

## Rule

- **Never commit or push directly to `main`.** `main` is the integrated, released branch; it is not
  a working branch.
- Create a topic branch from an up-to-date `main` (for example `feat/short-name`, `fix/short-name`,
  `docs/short-name`) and commit there.
- Open a pull request targeting `main`. The PR must:
  - keep the required checks green (`lint`, `test` — including the coverage baseline gate, `preview`
    for the blog, `preview-ui` for ui-landing, and `preview-okr-web` for the OKR app);
  - include a changeset for any change that affects a workspace, or an empty changeset when the
    change genuinely needs no release (see [`02-changesets.md`](02-changesets.md) and
    [`RELEASING.md`](../../../RELEASING.md)); commit the changeset together with the workspace
    change;
  - reference the tracking issue: `Refs #<n>` in PRs targeting `preview`, and `Closes #<n>` in the
    `preview` → `main` promotion PR for issues fully delivered by that batch (see
    [`09-issues-workflow.md`](09-issues-workflow.md));
  - mirror the issue's labels on the PR (same `type:*`/`area:*`; promotion PRs are labelled
    `release` instead of a `type:*`);
  - post and maintain a single `## Entries in this PR (maintained)` comment listing every entry
    (linked issues, constituent changes, previews, verification, follow-ups, next step), edited
    whenever scope/head/checks change and final-refreshed before merge (see
    [`09-issues-workflow.md`](09-issues-workflow.md));
  - be merged with squash so each PR becomes one clean commit on `main`.
- Never force-push to `main`, rewrite its history, or delete it.
- Release commits produced by `bun run version:packages` also land through a PR — do not push them
  directly.
- An emergency direct push is only acceptable with repository-admin approval and must be followed by
  a retroactive PR describing the change.

## Agent completion: open the PR, then watch in the background

When an agent finishes a task and local verification is green, it completes the finalize wave itself
instead of handing the mechanics back to the user:

1. Cut a topic branch from the work's corresponding target branch (the integration branch the work
   was based on — currently `preview` for feature work, following the recent PR flow; `main` only
   for release-flow branches), commit including the changeset, push, and open the PR against that
   target. Do not ask the user to perform these steps.
2. **Return early; do not serially wait for CI.** Report the PR link, head SHA, and the checks state
   at open time (pending is fine), register a background watch on the PR (checks, comments,
   conflicts, merge/close), and end the turn. Blocking on sleep/poll loops or `gh --watch` to await
   check results is a scheduling bug: CI minutes are a parallel wave owned by GitHub Actions, not a
   serial stage of the agent's turn (see [`08-task-graph.md`](08-task-graph.md), invariants 2 and
   6).
3. Wake events drive the next action: on failed checks, read the logs (`gh` / CI log tools), fix,
   push an update to the same branch, and re-watch; on passed required checks, report readiness. A
   wake is not a merge decision — merge only when the user has asked for it or the workflow already
   agreed it.

## Local guard

Run once per clone:

```bash
bun run hooks:install
```

This sets `core.hooksPath` to `.githooks`. The `pre-push` hook rejects any push whose remote ref is
`refs/heads/main`, regardless of the local branch. It is a safety net for accidents, not a
substitute for server-side protection.

The `pre-commit` hook **auto-formats staged files with Oxfmt** (and restages them), so formatting is
fixed at commit time instead of failing CI's `check:format` step afterwards — the
`precommit-format-hook` checkpoint guarantees the hook file itself cannot silently disappear. The
`pre-push` hook then re-runs the fast gates (`check:format`, `lint:code`, `check:md`) locally; the
full test suite and e2e remain CI's job (they are the slow tail, and CI caches make them cheaper
there). Formatting applies to whole staged files: partially staged files are restaged in full after
formatting.

## Server-side protection

GitHub branch protection on `main` is enabled (the repository is public): pull requests are required
before merging, the `lint`, `test`, `preview`, `preview-ui` and `preview-okr-web` status checks must
pass, and branches must be up to date with `main`, and force pushes and deletion of `main` are
blocked. Squash merges are used to keep one commit per PR. Coverage is enforced inside the required
`test` check by the `Enforce coverage baseline` step: a drop below
[`coverage-baseline.json`](../../../coverage-baseline.json) fails that step and therefore blocks the
merge; no extra status check needs to be configured.

The local `pre-push` hook remains as an early warning; server-side protection is the authoritative
enforcement.
