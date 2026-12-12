# Changesets before commit

Scope: every developer and AI agent in this repository, before every commit that modifies any
workspace under `apps/` or `packages/`.

## Rule

- **Every commit that changes a workspace (`apps/*` or `packages/*`) must include a matching
  `.changeset/*.md` file in the same commit.** Never commit workspace changes first with the
  intention of adding a changeset later.
- Check both staged and unstaged workspace paths before committing (`git status` /
  `git diff --name-only`) and verify that every directly modified workspace has a corresponding
  entry in `.changeset/*.md` (including private apps and `@ilovecode33/ai-rules`, which are
  versioned via `privatePackages: { version: true, tag: false }`).
- If a change touches only tests, comments, or non-releasable internal details and genuinely needs
  no version bump, commit an **empty changeset** (`bun run changeset -- --empty`) rather than
  skipping `.changeset/`.

## Authoring a changeset

1. Identify the directly modified workspaces by their `package.json` `"name"` (always scoped as
   `@ilovecode33/*`). Do not list transitive dependents — Changesets bumps `ui*` (`fixed` group) and
   internal dependents (`updateInternalDependencies: "patch"`) automatically.
2. Create or update `.changeset/<short-kebab-name>.md` (or run `bun run changeset`) with valid YAML
   frontmatter fenced by opening and closing `---` lines:

   ```md
   ---
   "@ilovecode33/blog": patch
   ---

   Short summary of the change for changelog readers.
   ```

3. Choose the bump level:
   - `patch` — bug fixes, style/accessibility adjustments, refactors, documentation or rule updates.
   - `minor` — new components, routes, features, or new backward-compatible capabilities.
   - `major` — breaking public API or persisted-schema changes.
4. Format and lint the changeset file together with all Markdown files before committing:

   ```bash
   bun run format && bun run check:md
   ```

5. Check branch status before merging or pushing:

   ```bash
   bun run check:changesets
   ```

   Remember that `changeset status --since=origin/main` evaluates diffs against `origin/main`, so
   during a commit-by-commit workflow on a local branch, also verify that the `.changeset/*.md`
   files included in your commit match the workspaces you actually changed.

## Whole-project release

Releases are batched, not per-PR: feature PRs target `preview`, and one `preview` → `main` merge
plus the automated version PR consumes all pending changesets (per package the highest bump wins — N
patches are one patch bump; the `ui*` fixed group moves together). Follow the SOP in
[`RELEASING.md`](../../../RELEASING.md); do not bump versions by hand outside that flow.

## Links

- [`RELEASING.md`](../../../RELEASING.md) — Changesets configuration, dependent bumps, and release
  PRs
- [`01-git-workflow.md`](01-git-workflow.md) — topic branches, PR checks, and `main` branch
  protection
- [`03-deployment.md`](03-deployment.md) — build-time dry-run versioning and production deploy
  workflows
