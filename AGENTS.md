# AGENTS.md — Agent Rules for This Repository

You are the maintenance agent for this monorepo. These rules apply to **every** change in this
repository and take priority over personal preference.

## 0. Language and documentation (important)

- **The project is English by default.** All documentation (`README.md`, `AGENTS.md`, the rule
  documents in `packages/ai-rules/`, code comments where added) must be written in English.
- Design principles, entry/exit criteria, and agent rules belong **only** in `AGENTS.md` and the
  split rule documents under `packages/ai-rules/`.
- **Never** put design-principle text, the HIG link, or slogans such as "mobile-first / touch-first
  / 44pt" into a landing page, demo, product UI, or component story meant for end users.
  - The landing page shows what components look like and how they are used — nothing about the rules
    behind them.
  - Principles are for developers and agents to follow, not copy for users.
- User-facing text in the landing page is localized by the app-level i18n module
  (`apps/ui-landing/src/i18n.ts`) with `en` (default), `zh-TW`, and `de`.
- If a user asks for principles "as agent rules", edit this file — do not edit the landing page.

## 1. Design principles (Apple HIG) — apply to all UI work

Reference:
[Apple Human Interface Guidelines: Design principles](https://developer.apple.com/design/human-interface-guidelines/design-principles)

| Principle          | What you must ensure                                                                                                                                 |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Purpose**        | One component does one job. No special-case branches for a single caller. If you cannot state its purpose in one sentence, do not add it.            |
| **Agency**         | Users can undo or leave: a Sheet closes via backdrop or ✕; no unexpected automatic actions.                                                          |
| **Responsibility** | State is visible and immediate: `aria-pressed` / `aria-checked` / `aria-selected` stay in sync with visuals. Errors are not conveyed by color alone. |
| **Familiarity**    | Follow platform conventions (iOS-style segmented control, switch, bottom sheet). Button labels use verbs.                                            |
| **Flexibility**    | One component works with touch, mouse, keyboard, VoiceOver, and dynamic font sizes.                                                                  |
| **Simplicity**     | Minimal props; extend native HTML attributes where possible. Avoid boolean-flag explosions.                                                          |
| **Craft**          | Use only design tokens from `styles.css`. Never hardcode colors, spacing, radii, or animation timings.                                               |
| **Delight**        | Motion only for state feedback and only when `prefers-reduced-motion` allows it. No decorative animation.                                            |

## 2. Mobile-first

- Base CSS targets a phone; desktop refinements belong only in `@media (min-width: 768px)`.
- Single-column / stacked layouts; no fixed widths. Use `var(--space-*)` and `minmax()`.
- No horizontal scrolling at 375px width.
- Every interactive element is at least 44 × 44 pt (`var(--touch)`), including icon buttons,
  switches, and segmented items.
- Handle safe areas with `env(safe-area-inset-*)` through the `--safe-*` tokens.
- Form inputs are at least 16px to avoid iOS Safari auto-zoom.

## 3. User-first / touch-first

- Put primary actions within thumb reach; keep destructive actions away from the main touch zone.
- No feature may depend on hover. Hover is a bonus only.
- Every interaction gives immediate feedback (`:active` plus synced ARIA state).
- Any operation that can lose data must be undoable or cancellable.
- Keyboard parity: sensible Tab order, a 2px accent `:focus-visible` ring, Enter/Space activation.
- Text contrast ≥ 4.5:1; support `prefers-color-scheme` and dynamic font sizes.
- Respect `prefers-reduced-motion`.

## 4. `packages/ui` rules

- Read the rules in `packages/ai-rules/` before adding a component, starting with
  [`02-component-entry.md`](packages/ai-rules/02-ui/02-component-entry.md).
- Export every component and hook from `src/index.ts`. Shared types live in `@ilovecode33/ui-types`,
  grouped by domain; `ui` and `ui-core` do not re-export them.
- All user-facing text is passed via props **with English defaults**; the library must not depend on
  any i18n package. Localization is the consuming app's job.
- Providers support `defaultTheme` / `defaultAccent` overrides; keep the `gallery.theme` /
  `gallery.accent` storage keys unchanged.
- Every non-trivial component must appear in the landing page's **Component details** section in at
  least one real usage scenario — not an isolated button showcase.
- Do not add runtime dependencies without explaining why in the commit or an issue.
- After style changes, check the landing page at both 375px and 1280px.

## 5. Engineering workflow

- Use Bun as the package manager; every package name uses the `@ilovecode33/` scope. Follow
  [`06-infrastructure-toolchain.md`](packages/ai-rules/04-workflow/06-infrastructure-toolchain.md)
  for the standard stack: apps build with Vite 8 (`apps/*/vite.config.ts`, `index.html` at app root,
  `build.assetsDir: "static"`), shared libraries build with `tsdown` in unbundled mode
  (`unbundle: true` in `scripts/tsdown-lib.mjs`) so per-module imports and CSS Modules stay intact,
  tests run with Vitest (`vitest.shared.mts` + `scripts/vitest-setup.ts`), and linting/formatting
  use Oxlint (`bun run lint:code`) + Oxfmt (`bun run format`). There is no standalone Storybook —
  component showcase lives in `apps/ui-landing`.
- Every frontend project follows
  [`01-frontend-project.md`](packages/ai-rules/03-architecture/01-frontend-project.md) (CSS Modules
  only, same-name `Name.tsx` / `Name.module.css` / `Name.spec.tsx`) and
  [`04-routing-and-navigation.md`](packages/ai-rules/03-architecture/04-routing-and-navigation.md)
  (single route model, contextual Back with canonical parent fallback, and `<Breadcrumb>` trails on
  nested views).
- Every shared library and SDK under `packages/*` follows
  [`03-library-packages.md`](packages/ai-rules/03-architecture/03-library-packages.md) (single
  `src/index.ts` entry, app-independent boundaries, colocated specs, deterministic tests).
- **Minimum file granularity & folder management**: Author hand-written source modules at the
  smallest cohesive granularity (keep files small and single-purpose — avoid large multi-concern
  files such as 200+ line `merge.ts` or `realtime.ts`) and organize related files inside focused
  subfolders (`src/<feature>/` with an `index.ts` barrel where consumed as one unit) alongside their
  colocated specs. Split any module or view once it accumulates distinct sub-algorithms, lifecycle
  stages, or independent UI sections.
- Do not map workspace `paths` in app `tsconfig.json` files to library `src` (only `apps/ui-landing`
  keeps `paths` for `scripts/generate-library-reference.ts`, while Vite ignores `paths` during
  bundling); resolve runtime imports through each library's built `dist`. `turbo` `dev` builds
  dependencies first (`dependsOn: ["^build"]`) and then runs their `tsdown --watch` tasks alongside
  Vite, so use the dependency-aware filter: `bunx turbo run dev --filter=@ilovecode33/okr-web...`.
  Library builds keep `--no-clean` (`clean: false`) so rebuilding in place never breaks running dev
  watchers or concurrent CI jobs.
- Schedule multi-step work as a task graph, not a checklist: every serial edge cites a data,
  control, shared-state, or fail-fast justification, and read-only checks on a frozen tree run in
  one parallel wave (`scripts/run-parallel.ts`) — see
  [`08-task-graph.md`](packages/ai-rules/04-workflow/08-task-graph.md); machine-checkable graph
  invariants run in `bun run check:rules`.
- Be self-driving inside your authority: when available tools can answer a question empirically
  (command timings, `gh` run/job data, `bunx cf … --dry-run`), measure and decide instead of
  deferring the question to the user. Escalate only permission boundaries, missing credentials, or
  genuine preference trade-offs — and then bring measured options, not an open question.
- Repository invariants are enforced by the `@ilovecode33/repo-rules` library
  (`packages/repo-rules`): checkpoints are individually selectable (`RepoCheckOptions`, CLI
  `--only`/`--skip`), default all enabled, unknown ids fail loudly. Turbo's `check:rules` task
  builds and runs it (`bun run check:rules`); add new invariants as checkpoints there, not as ad-hoc
  scripts. Written rules are expensive (tokens + review attention): classify every new rule —
  executable check first, prose only for rationale/judgment — per
  [`04-written-rules-are-expensive.md`](packages/ai-rules/01-design/04-written-rules-are-expensive.md).
- **Dependencies bump monthly**: follow the tiered SOP (in-range → range widening → majors in
  separate PRs), append the bump log row, and let `deps-monthly.yml` open the monthly issue. See
  [`10-dependency-bumps.md`](packages/ai-rules/04-workflow/10-dependency-bumps.md).
- TypeScript 7 removes `baseUrl`; write `paths` relative to the tsconfig file and declare `*.css` /
  `*.module.css` in an `env.d.ts` or `css-modules.d.ts` for every side-effect CSS import.
- `@ilovecode33/ui` builds in bundleless mode: component CSS Modules stay attached to their
  component imports, and `UIFoundation` loads the global `styles.css` (tokens + base/reset)
  internally. Wrap the app in `UIFoundation`; import `styles.css` explicitly only when using
  components without it.
- Common commands:
  - `bunx turbo run typecheck build`
  - `bunx turbo run dev --filter=@ilovecode33/ui-landing...` (3200)
  - `bunx turbo run dev --filter=@ilovecode33/okr-web...` (3201)
- Follow
  [`07-caching-and-remote-cache.md`](packages/ai-rules/04-workflow/07-caching-and-remote-cache.md):
  `turbo.json` task `outputs` must be accurate, otherwise a cache hit restores nothing, and app-only
  `env` vars (`PUBLIC_PR_NUMBER`, `PUBLIC_BLOG_API_URL`, `PUBLIC_SYNC_URL`, `PUBLIC_APP_VERSION`)
  plus `.changeset/*.md` inputs belong strictly in package-level `apps/*/turbo.json` overrides so
  preview variables never invalidate libraries. The remote cache is the primary cache: every
  workflow forwards `TURBO_TOKEN` + `TURBO_TEAM` (Vercel) or `TURBO_API` (self-hosted) from its
  top-level `env:` block, and `./.github/actions/turbo-cache` restores `.turbo/cache` only when no
  token is configured. See `## Caching` in [`README.md`](README.md); never add remote-cache
  configuration to a single deploy workflow.
- Versioning and changelogs are managed with Changesets; follow [`RELEASING.md`](RELEASING.md) and
  [`02-changesets.md`](packages/ai-rules/04-workflow/02-changesets.md) to ensure every commit that
  modifies a workspace includes a matching `.changeset/*.md` file before committing.
- Persisted data changes only through a versioned migration: bump the schema constant, keep old
  records readable, back up unreadable values, and refuse records from a newer release. See
  [`02-data-migrations.md`](packages/ai-rules/03-architecture/02-data-migrations.md).
- Judge code design and architecture work with
  [`05-code-design-review.md`](packages/ai-rules/03-architecture/05-code-design-review.md):
  first-principles layers (purpose, invariants, dependency direction, state/data flow, change
  pressure, red flags), with every finding triaged as must / should / won't.
- The `@ilovecode33/ai-rules` workspace holds the project rules as plain Markdown documents grouped
  under `packages/ai-rules/01-design/` through `04-workflow/`, with an index in
  `packages/ai-rules/README.md`. Rule content lives only in `AGENTS.md` and that workspace.
- Format code, styles, JSON, YAML, and Markdown with `bun run format` (Oxfmt), lint code with
  `bun run lint:code` (Oxlint), and check formatting + Markdown with `bun run check:md` (Oxfmt +
  markdownlint); see
  [`04-markdown-documentation.md`](packages/ai-rules/04-workflow/04-markdown-documentation.md).
- **Never push directly to `main`** — work on a topic branch and merge through a PR with green
  checks and a changeset. When a task finishes, the agent opens the PR itself against the
  corresponding target branch, reports link/head/checks state immediately, and watches checks in the
  background instead of blocking on them. See
  [`01-git-workflow.md`](packages/ai-rules/04-workflow/01-git-workflow.md); install the local guard
  with `bun run hooks:install` (pre-commit auto-formats staged files with Oxfmt so format-only CI
  failures cannot happen; pre-push re-runs the fast format/lint/md gates).
- **GitHub Issues are the work queue** for requirements, bugs, todos, and follow-ups: file or update
  an issue in the same session a future item surfaces (never leave it only in chat/PR comments),
  label it (`type:*` exactly one, `area:*` when clear) with acceptance criteria using the
  `.github/ISSUE_TEMPLATE/` forms, link it to the thread and PR (`Refs #<n>` into `preview`,
  `Closes #<n>` in the promotion PR to `main`; PR labels mirror the issue's `type:*`/`area:*`,
  promotions use `release`; claim work by swapping `status:todo` → `status:ongoing` before coding —
  never pick an `ongoing` issue — and solve independent todos in parallel subagents, one isolated
  worktree per issue), maintain a single `## Entries in this PR (maintained)` comment on every PR
  listing all its entries, and check the queue (dashboard `/api/issues?label=status:todo`) before
  inventing new work. See
  [`09-issues-workflow.md`](packages/ai-rules/04-workflow/09-issues-workflow.md).
- Every production deploy workflow (`.github/workflows/deploy-*.yml`) deploys directly on pushes to
  `main` without waiting for the version-bump PR. Apps that embed `PUBLIC_APP_VERSION` resolve their
  upcoming release version via [`scripts/resolve-app-version.mjs`](scripts/resolve-app-version.mjs)
  (a non-mutating Changesets dry-run), while `release.yml` updates `package.json` and `CHANGELOG.md`
  asynchronously. Keep `workflow_dispatch` and a non-cancelling `concurrency` group. See
  [`03-deployment.md`](packages/ai-rules/04-workflow/03-deployment.md).

## 6. Definition of done

Before declaring work complete:

1. `bun run lint:code && bun run check:md && bunx turbo run typecheck build test` is green.
2. If `packages/ui` changed, the **Component details** section covers the new scenario and was
   checked at 375px and 1280px. For gesture, motion, overlay, or scroll-lock changes, verify the
   full interactive flow in a real 375px browser (monotonic dismiss without upward rebound, smooth
   snap-back without flicker, and no background scroll pass-through).
3. If styles changed, self-check against sections 1–3 (44pt, ARIA, focus ring, reduced motion, dark
   mode).
4. No design-principle copy in demos or the landing page (see section 0).
5. Any commit modifying a workspace includes a corresponding `.changeset/*.md` file (or an empty
   changeset when no release is needed) per
   [`02-changesets.md`](packages/ai-rules/04-workflow/02-changesets.md), and
   `bun run check:changesets` is green.
6. Any changed behavior, convention, or setup is promptly updated in the relevant documentation
   (`README.md`, `AGENTS.md`, or `packages/ai-rules/`), and `bun run format` / `bun run check:md`
   pass. In `okr-web`, update the privacy, help, and open-source pages in the same change that
   alters what they describe, per
   [`05-user-facing-documents.md`](packages/ai-rules/04-workflow/05-user-facing-documents.md).
7. Any added or changed deploy workflow follows section 5 and
   [`03-deployment.md`](packages/ai-rules/04-workflow/03-deployment.md) (build-time dry-run version
   for web apps, `workflow_dispatch`, non-cancelling concurrency).
8. Never commit `node_modules`, `dist`, or `.turbo`.
