# @ilovecode33/ai-rules

Private, unpublished workspace that indexes the project's AI rules as topic-based Markdown
documents, organized into numbered groups that apply across the repository.

Project-level AI rules for this repository. This workspace holds the rules as plain Markdown
documents, split by group and topic so an agent can open only what it needs. Package-specific APIs
and setups live in each workspace's own `README.md`, while general cross-project standards live
here. [`AGENTS.md`](../../AGENTS.md) remains the agent entry point; it points here instead of
duplicating rule content.

Do not copy these principles into landing pages, demos, product UI, or component stories — they are
rules for developers and agents, not user-facing copy.

## Rule index

### 01 · Design & Accessibility Foundations

| Rule                                                                            | Scope                                                                       |
| ------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| [01 · Design principles](01-design/01-design-principles.md)                     | HIG principle mapping; all UI projects                                      |
| [02 · Mobile-first](01-design/02-mobile-first.md)                               | Phone base, 375px, touch sizes, safe areas; all UI                          |
| [03 · User-first / touch-first](01-design/03-user-first.md)                     | Feedback, keyboard parity, contrast, reduced motion                         |
| [04 · Written rules are expensive](01-design/04-written-rules-are-expensive.md) | Move rules into code/tests/tools; prose is the last resort (poteto pyramid) |

### 02 · UI & Component Standards

| Rule                                                                         | Scope                                                                       |
| ---------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| [01 · Floating surfaces and gesture feedback](02-ui/01-floating-surfaces.md) | Glass material, halos/portals, drag deformation, gesture & sheet rules      |
| [02 · Component entry criteria](02-ui/02-component-entry.md)                 | What must be true before any new component is merged                        |
| [03 · Release exit criteria](02-ui/03-release-exit.md)                       | Pre-release / pre-merge accessibility, viewport, motion, and build checks   |
| [04 · Deprecation and removal](02-ui/04-deprecation.md)                      | When to deprecate or remove shared packages, components, or APIs            |
| [05 · PR checklist](02-ui/05-pr-checklist.md)                                | Copyable checklist for UI PRs across apps and libraries                     |
| [06 · Drag deformation](02-ui/06-drag-deformation.md)                        | Vocabulary and contract for elastic drag deformation, bloom, and pill slide |

### 03 · Architecture & Packages

| Rule                                                                             | Scope                                                                                |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| [01 · Frontend project conventions](03-architecture/01-frontend-project.md)      | CSS Modules only, same-name component/style/test files across apps and UI packages   |
| [02 · Persisted data and migrations](03-architecture/02-data-migrations.md)      | Version every durable store; keep old records readable, back up corrupt, block newer |
| [03 · Library and package conventions](03-architecture/03-library-packages.md)   | Public entries, modularity, bundleless styles, type ownership, deterministic tests   |
| [04 · Routing and back navigation](03-architecture/04-routing-and-navigation.md) | Single route model, contextual Back with canonical fallback, and Breadcrumb trails   |
| [05 · Code design and review](03-architecture/05-code-design-review.md)          | First-principles audit layers, triaged as must / should / won't                      |

### 04 · Engineering Workflow & Releases

| Rule                                                                        | Scope                                                                                                |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| [01 · Git workflow](04-workflow/01-git-workflow.md)                         | Never push directly to `main`; branch, PR, checks, changesets                                        |
| [02 · Changesets before commit](04-workflow/02-changesets.md)               | Include a matching `.changeset/*.md` file in every commit that changes a workspace                   |
| [03 · Deployment workflows](04-workflow/03-deployment.md)                   | Production deploys on `push` to `main`, build-time dry-run versions, and preview checks              |
| [04 · Formatting and Markdown](04-workflow/04-markdown-documentation.md)    | `oxfmt` (`bun run format`) for source files, `markdownlint-cli2` for Markdown documents              |
| [05 · User-facing documents](04-workflow/05-user-facing-documents.md)       | Keep privacy, help, and open-source pages in sync with behavior changes across locales               |
| [06 · Infrastructure toolchain](04-workflow/06-infrastructure-toolchain.md) | Standard toolchain: Vite, tsdown, Vitest, Oxlint, Oxfmt, Bun PM, Turborepo, Playwright               |
| [07 · Caching and remote cache](04-workflow/07-caching-and-remote-cache.md) | Two-level Turborepo cache, package-scoped `env`/`inputs`, workflow fallback, HTTP headers            |
| [08 · Task graphs and parallel waves](04-workflow/08-task-graph.md)         | Every serial edge cites a justification; read-only waves in parallel, critical path as budget        |
| [09 · Issues workflow](04-workflow/09-issues-workflow.md)                   | GitHub Issues are the work queue for requirements/todos; templates, labels, Refs→Closes at promotion |
| [10 · Dependency bumps](04-workflow/10-dependency-bumps.md)                 | Monthly dependency bump SOP (tiered: in-range → range widening → majors separately) + bump log       |

## Updating rules

Edit the relevant file in this workspace, then update any reference in
[`AGENTS.md`](../../AGENTS.md), [`README.md`](../../README.md) or
[`packages/ui/ROADMAP.md`](../ui/ROADMAP.md). Keep the files in English.

## Links

- [CHANGELOG.md](CHANGELOG.md) — release history
- [Repository README](../../README.md) and [RELEASING.md](../../RELEASING.md)
