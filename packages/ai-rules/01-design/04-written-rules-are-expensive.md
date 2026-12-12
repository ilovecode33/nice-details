# Written rules are expensive

> **Core thesis:** Rules in text files cost context tokens on every load and human attention on
> every review — the "poteto pyramid". ==Move each rule as far down the pyramid as it can go: into
> code, tests, and tools, where it is enforced on every run for free.==

A thousand prose rules can consume a noticeable slice of the context window before any work starts,
and still be forgotten mid-task. An executable check costs nothing until it fails, and when it fails
it says exactly what is wrong. Prose is the last resort for rules, not the default medium.

## The pyramid (cheapest and most durable at the bottom)

1. **Executable enforcement** — `@ilovecode33/repo-rules` checkpoints (`bun run check:rules`),
   unit/integration tests, typecheck, linters, CI gates, git hooks, branch protection. Runs on every
   PR; cannot be forgotten.
2. **Structured constraints at the point of action** — issue/PR templates with required fields and
   applied labels, schemas, tsconfig and package-boundary configuration. The environment makes the
   compliant choice the easy choice.
3. **Short pointers** — one-line entries in `AGENTS.md` and this index, linking to detail. These
   load in every session, so they must stay terse; detail belongs in the split document.
4. **Prose rationale** — the documents in this workspace. Reserved for _why_, trade-offs, and
   judgment calls that no tool can make. Loaded on demand, never restated at length elsewhere.

## Adding a rule: classify first

Every new rule must be classified before it is written down, and the classification is part of the
change:

- **Machine-checkable invariant** (a property of files, configs, or outputs): implement it as a
  `repo-rules` checkpoint in the same PR, with a fixture spec proving it catches violations and the
  real-repository pass test. The prose document then carries only the rationale and a pointer to the
  checkpoint id — never a prose-only invariant.
- **Tooling or format property**: extend the existing gate (`check:rules`, `check:md`, `lint:code`,
  typecheck, coverage) instead of describing the desired format in sentences.
- **Genuinely judgmental** (review taste, triage quality, sequencing): keep the prose short, put the
  checklist at the point of use, and state in the document that it is prose-only and why.
- **Not checkable today, plausibly checkable later**: file a `type:chore` issue naming the candidate
  invariant, instead of letting prose pretend to enforce it.

When a tool supersedes a written rule, shrink the written rule to a pointer (or deprecate it per
[`04-deprecation.md`](../02-ui/04-deprecation.md)) — keeping both copies is double cost and a drift
hazard. One rule, one home; everywhere else links to it.

## Current state (audited 2026-12-12)

24 rule documents (including this one) are indexed by `packages/ai-rules/README.md`; the
`ai-rules-index` checkpoint fails the build if a document is unindexed or a link dangles, so this
inventory cannot silently rot. Executable coverage, by area:

| Area                     | Enforced by executable checks                                                                                                   |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Design foundations       | `design-copy`, `mobile-css`, `css-modules`, `ui-library` checkpoints + component specs                                          |
| UI standards             | `ui-library` (spec colocation, types boundary, no-i18n-dependency) + visual/spec suites                                         |
| Architecture conventions | `workspace-conventions` (scope, Vite/tsdown/tsconfig shape, env defines, favicons, raw anchors), `css-modules`                  |
| Git / changesets / main  | `.githooks/pre-push` (no direct `main` pushes), branch-protection required checks, `check:changesets`                           |
| Deployment & caching     | `caching-workflows`, `turbo-graph`, `ci-job-graph` checkpoints                                                                  |
| Toolchain                | `workspace-conventions`, `logging-telemetry`, `script-chains`; `lint:code`/`check:md` gates                                     |
| Task graphs              | `script-chains`, `turbo-graph`, `ci-job-graph` checkpoints                                                                      |
| Issues workflow          | `issue-templates` checkpoint (templates exist, blank issues disabled, type labels applied) + dashboard untriaged/stale insights |
| Rule discoverability     | `ai-rules-index` checkpoint (this document included)                                                                            |

Consciously prose-only remainder: judgment-heavy guidance such as code-design review
(`03-architecture/05`), routing UX details, user-facing-document sync quality (`04-workflow/05`),
and triage quality (templates enforce the _form_; the dashboard surfaces _untriaged/stale_ items,
but whether a triage decision is good stays human). Each of these is a candidate for a future
checkpoint or template constraint — file that issue rather than expanding the prose when a new
sub-rule appears.

## Rule for rules

Before adding prose, ask: _"What runs this rule when nobody is reading?"_ If the answer is
"nothing", either build the check in the same change or write down why it stays prose-only.
Reviewers should treat a new prose-only invariant the way they treat untested code: a finding, not a
style preference.
