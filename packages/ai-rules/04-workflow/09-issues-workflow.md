# Issues workflow — GitHub Issues are the work queue

Scope: every requirement, bug, todo, and follow-up in this repository, human- or agent-authored.

Issues are the single durable queue for intended work. Chat messages, PR descriptions, and code
comments are ephemeral context; an issue carries the problem, scope, acceptance criteria, and
verification so work survives sessions, branches, and context resets. Pull requests implement;
issues track. The Dev Dashboard surfaces the queue live (below) so it can be inspected without
opening GitHub.

## When to file an issue

File (or update) an issue **in the same session it surfaces** whenever work will not be completed by
the change already in flight:

- a user requirement or future project that is not being implemented right now;
- a follow-up, tech-debt item, or cleanup discovered while doing other work;
- a bug that is observed but not fixed immediately;
- anything needing an owner decision, credentials, or a later session/PR to finish;
- work spanning multiple PRs.

Search first (`gh issue list`, GitHub search, or the dashboard `GET /api/issues`) and update the
existing issue instead of duplicating it. Trivial same-PR fixes (a typo, a one-line correction made
while already editing that spot) do not need one.

## Filing: templates and labels

Blank issues are disabled; use a template (`.github/ISSUE_TEMPLATE/`):

| Template      | For                            | Applied labels                 |
| ------------- | ------------------------------ | ------------------------------ |
| `feature.yml` | requirements, new capabilities | `type:feature` + `status:todo` |
| `bug.yml`     | defects, unexpected behavior   | `type:bug` + `status:todo`     |
| `todo.yml`    | chores, cleanup, follow-ups    | `type:chore` + `status:todo`   |

Every issue must additionally carry:

- exactly one `type:*` label (`type:feature`, `type:bug`, `type:chore`, or `type:docs` for
  documentation-only work) — an unlabeled issue is untriaged and the dashboard flags it;
- an `area:<surface>` label when the surface is clear (e.g. `area:dev-dashboard`, `area:ui`); create
  new area labels on demand rather than proliferating near-duplicates;
- exactly one `status:*` lifecycle label (next section): templates apply `status:todo` at filing;
- acceptance criteria as a checklist, plus how completion is verified (tests, preview, API); larger
  items also state scope/non-goals and any owner decision still needed.

## Label flow: issues and PRs mirror each other

GitHub labels ("tags") are the shared classification for the queue and its implementation — an issue
and the PR(s) delivering it must be findable by the same labels:

| Surface                           | Labels                                                                                                                                          |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Issue                             | exactly one `type:*` + `area:<surface>` when clear (above)                                                                                      |
| PR implementing an issue          | **mirror the issue's labels** (same `type:*`, same `area:*`) at PR creation; add an `area:*` for any additional surface the PR actually touches |
| Promotion PR (`preview` → `main`) | `release` (instead of a `type:*`), plus `Closes #<n>` for every issue delivered by the batch                                                    |
| Docs-only PR with no issue        | `type:docs` (+ `area:*` if clear), and the PR body states why no issue was needed                                                               |

Do not invent parallel taxonomies per surface ("feature" on PRs vs `type:feature` on issues) — one
vocabulary everywhere. Create a new `area:*` label once and reuse it; never free-text
near-duplicates.

Note the distinct **Permanent** tag in the Dev Dashboard: that is payload/UI metadata
(`kind`/`permanent` on branch groups — production and shared-preview are permanent, per-branch
previews ephemeral; see [`01-frontend-project.md`](../03-architecture/01-frontend-project.md) §5),
not a GitHub label. Preview/Lighthouse bot comments on PRs are evidence links, not tags either.

## Status lifecycle: `status:todo` → `status:ongoing`

Classification says _what kind_ of work; status says _whether it is claimed_ — the duplicate-work
guard. Exactly one status label at a time, on issues only (PRs never carry `status:*`; an open
linked PR is their progress signal):

- **`status:todo`** — queued and unclaimed. Templates apply it at filing; triage adds
  `type:*`/`area:*` but keeps it.
- **`status:ongoing`** — claimed by a named person/agent and actively being worked. Claiming is one
  atomic-feeling step, done **before writing code**: swap `status:todo` → `status:ongoing` and post
  a short claim comment (who/what, branch or PR when known). Never pick up an issue that already
  carries `status:ongoing` — pick the next `status:todo`, or ask the owner.
- **Closed** — at promotion the issue closes (see Lifecycle); `status:ongoing` may be removed then,
  but closure itself is the terminal signal.

Stale claims decay visibly, not silently: the dashboard's `stale-issues` insight (30+ days without
an update) is the backstop, and an `status:ongoing` issue with no linked active PR and no recent
activity gets a ping comment before anyone reclaims it — reclaim by comment + label swap, never by
quietly starting duplicate work.

## Bidirectional linking: issue ↔ PR

The connection runs both ways, and each direction has a concrete mechanism — do not rely on goodwill
synchronization:

- **PR → issue** (the PR points at the work): the PR body carries `Refs #<n>` (into `preview`) or
  `Closes #<n>` (promotion to `main`) — one keyword per issue when a PR delivers several; the branch
  is named for the issue scope; the PR mirrors the issue's labels.
- **Issue → PR** (the issue points back at the work): GitHub automatically cross-references the
  issue's timeline when a PR mentions it, **and** the agent/human opening the PR posts a short
  comment on the issue linking the PR ("Implementing in PR #N — preview URL once deployed"). At
  `preview` merge, comment again ("Landed in `preview` via PR #N; closes at promotion"), so the
  issue is an accurate status page, not just a title.
- **Many-to-many is normal**: one issue may take several PRs (each `Refs` it; the issue closes only
  when its full acceptance criteria are met), and one PR may deliver several issues (list each;
  labels = union of `area:*`, plus the primary issue's `type:*`).
- **Verify both directions before acting**: before merging a PR, check every referenced issue's
  acceptance criteria are addressed (or explicitly descoped on the issue); before closing an issue,
  check its linked PRs actually merged to `main`.
- In the T3 thread, mirror the GitHub links with `link_issue` (issue ↔ thread) and the PR links —
  thread, issue, and PR form the same triangle of provenance.

Dashboard rendering of these links (`linkedPrNumbers`/`linkedIssueNumbers`) is tracked separately so
the rules above are not blocked on the display surface.

## Every PR carries a maintained entries comment

The PR body is static intent; the live index of what the PR contains is a separate, single top-level
comment headed `## Entries in this PR (maintained)`:

- **Post it in the same turn the PR opens** (starting from the entries section of
  `.github/pull_request_template.md`, whose existence the `pr-template` checkpoint enforces).
- **List every entry**: linked issue(s) with their `Refs`/`Closes` intent, each constituent change
  (files/packages/sub-items — for a promotion PR, every constituent PR and issue closed), labels,
  preview URLs, verification evidence, follow-ups filed (as issues, with numbers), and the next step
  (merge to `preview`, then promotion).
- **Maintain it**: edit that same comment whenever scope, head SHA, previews, or checks change, and
  final-refresh it before merge so it remains accurate as the post-merge record. If the tooling in
  use cannot edit a comment, post a superseding `Entries in this PR (maintained) — update` comment;
  the latest one is canonical and scattered partial summaries are not.
- Promotions enumerate the whole batch in their entries comment — a promotion is exactly the PR
  whose contents nobody can see from its diff alone.

## Lifecycle

1. **Triage** — `type:*`/`area:*` labels + `status:todo` + acceptance criteria complete enough that
   another agent could start cold.
2. **Pick up** — claim it (`status:todo` → `status:ongoing` + claim comment), link the issue to the
   working thread (T3 `link_issue`), branch from it (`feat/<issue-scope>`, `fix/<issue-scope>`, …),
   and check the queue for related open issues before starting new work.
3. **Implement via PR to `preview`** — the PR body references the issue with `Refs #<n>` (not
   `Closes`: merges into the non-default `preview` branch do not auto-close) and the PR carries the
   issue's mirrored labels (see label flow above). Partial landing? Keep the issue open and comment
   what remains.
4. **Close at promotion** — the `release`-labelled `preview` → `main` promotion PR body carries
   `Closes #<n>` for every issue whose full scope landed in that batch; GitHub closes them on merge
   to `main`. If a closing keyword was missed, close manually only after verifying on production,
   with a comment linking the PR(s) that delivered it.
5. **Stale hygiene** — the dashboard's `stale-issues` insight flags issues untouched for 30+ days:
   work on them, reprioritize with a comment, or close as wontfix with the reason recorded. Never
   silently delete the history by closing without explanation.

## Picking work — and solving the queue in parallel

The queue is meant to be _listed_ and _picked from_, not remembered:

1. **List**: `GET /api/issues?label=status:todo` on the dashboard (or
   `gh issue list --label status:todo --state open`) — every unclaimed item in one view.
2. **Pick**: owner-named issue first; otherwise bugs before features before chores, oldest
   `status:todo` first within a type. Never pick `status:ongoing`.
3. **Claim** (status swap + comment, above), then run the normal cycle.

When asked to _solve the existing issues_ (or several independent todos are queued), fan out with
subagents instead of working them serially:

- **One subagent per issue**, launched concurrently, each in an **isolated git worktree** on its own
  branch from `preview`. The brief must carry: issue number + acceptance criteria, scope and
  non-goals, the standard gates (format/lint/rules/typecheck/test, changeset), and the delivery
  contract — PR to `preview` (`Refs #<n>`, mirrored labels, maintained entries comment), **no merge
  and no PR watch** (the main agent integrates).
- **Independence check first**: issues touching the same files/state are serialized or split by
  scope; truly independent issues (disjoint packages/areas) are the parallel set.
- **Blocked issues get a research subagent, not a fake implementation**: owner decisions,
  secrets/credentials, and external dependencies become an inventory/report (or stay `status:todo`
  with the blocker recorded on the issue).
- **Main agent integrates**: review each PR as its checks land, merge sequentially (each merge moves
  `preview`, so later branches may need a branch update — resolve trivial registration/list
  conflicts by union), keep entries comments current, and batch-close via the promotion PR.

## Agent rules

- **Never leave a follow-up only in chat or a PR comment.** If you discover or are handed future
  work, file/update the issue in the same turn and link it in your reply.
- **Link both ways, label both ways**: issue ↔ thread (`link_issue` when filing or adopting), PR →
  issue (`Refs`/`Closes` in the PR body), issue → PR (cross-reference comment when the PR opens and
  again at `preview` merge), and PR labels mirror the issue's `type:*`/`area:*` (or `release` for
  promotions). A PR implementing tracked work without an issue reference must say why no issue is
  needed.
- **Claim before coding**: swap `status:todo` → `status:ongoing` (+ claim comment) before writing
  code; never start on an `status:ongoing` issue — that label is the duplicate-work guard.
- **Parallelize independent issues with subagents**: when asked to solve the existing issues, list
  `status:todo`, classify blocked vs codeable, and run one subagent per independent issue in its own
  worktree (see "Picking work" above); the main agent reviews/merges sequentially.
- **Maintain the entries comment**: every PR posts `## Entries in this PR (maintained)` when opened
  and keeps that single comment current through merge (see above) — stale entries are a finding.
- **Check the queue before inventing work**: when asked what to do next, read `/api/issues`
  (optionally `?label=type:chore`) and the `untriaged-issues`/`stale-issues` insights first.
- **Close means done on `main`**: do not close an issue at `preview` merge time; the queue stays
  honest about what production actually contains.

## Dashboard surface (reference implementation)

`apps/dev-dashboard` exposes the queue machine-readably (see its README): `GET /api/issues`
(optional `?label=`, `?author=`, `?q=`; PRs excluded by the Worker), the `issues` section of
`GET /api/summary`, Markdown negotiation, and derived insights `untriaged-issues` (no labels) and
`stale-issues` (30+ days untouched). Failures degrade as `issuesError` without breaking PR or
Cloudflare sections. Agents should prefer these endpoints over scraping GitHub HTML.

## Definition of done (per issue)

Acceptance criteria are met and verified on `main` (production), evidence is linked from the PRs,
and the issue is closed by the promotion PR (or manually with rationale when a keyword was missed).
Descoping is recorded on the issue itself, not only in chat.
