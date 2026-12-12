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

| Template      | For                            | Applied label  |
| ------------- | ------------------------------ | -------------- |
| `feature.yml` | requirements, new capabilities | `type:feature` |
| `bug.yml`     | defects, unexpected behavior   | `type:bug`     |
| `todo.yml`    | chores, cleanup, follow-ups    | `type:chore`   |

Every issue must additionally carry:

- exactly one `type:*` label (`type:feature`, `type:bug`, `type:chore`, or `type:docs` for
  documentation-only work) — an unlabeled issue is untriaged and the dashboard flags it;
- an `area:<surface>` label when the surface is clear (e.g. `area:dev-dashboard`, `area:ui`); create
  new area labels on demand rather than proliferating near-duplicates;
- acceptance criteria as a checklist, plus how completion is verified (tests, preview, API); larger
  items also state scope/non-goals and any owner decision still needed.

## Lifecycle

1. **Triage** — labels + acceptance criteria complete enough that another agent could start cold.
2. **Pick up** — link the issue to the working thread (T3 `link_issue`), branch from it
   (`feat/<issue-scope>`, `fix/<issue-scope>`, …), and check the queue for related open issues
   before starting new work.
3. **Implement via PR to `preview`** — the PR body references the issue with `Refs #<n>` (not
   `Closes`: merges into the non-default `preview` branch do not auto-close). Partial landing? Keep
   the issue open and comment what remains.
4. **Close at promotion** — the `preview` → `main` promotion PR body carries `Closes #<n>` for every
   issue whose full scope landed in that batch; GitHub closes them on merge to `main`. If a closing
   keyword was missed, close manually only after verifying on production, with a comment linking the
   PR(s) that delivered it.
5. **Stale hygiene** — the dashboard's `stale-issues` insight flags issues untouched for 30+ days:
   work on them, reprioritize with a comment, or close as wontfix with the reason recorded. Never
   silently delete the history by closing without explanation.

## Agent rules

- **Never leave a follow-up only in chat or a PR comment.** If you discover or are handed future
  work, file/update the issue in the same turn and link it in your reply.
- **Link both ways**: issue ↔ thread (`link_issue` when filing or adopting), issue ↔ PR
  (`Refs`/`Closes` as above). A PR implementing tracked work without an issue reference must say why
  no issue is needed.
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
