---
date: 2026-12-12
---

# How I cycle work: issues in, preview out, production closes the loop

> **Core thesis:** Chat is where work is discussed, but it should not be where work lives. ==GitHub
> issues are my queue, pull requests are how work proves itself on a preview, and production —
> observed live by my dashboard — is what actually closes the loop.==

Every task in this monorepo now travels the same cycle. The stages are deliberately boring: the goal
is that any piece of work, picked up cold weeks later, can be reconstructed from its issue, its PRs,
and what the dashboard says is running — without asking me what we talked about.

## 1. The cycle at a glance

```mermaid
flowchart TD
  Start(["Work surfaces"]):::primary --> Issue["GitHub issue<br/>one type label + area label"]:::accent
  Issue --> Branch["Branch from preview<br/>link issue in thread"]
  Branch --> PR["PR to preview<br/>Refs n + mirrored labels"]
  PR --> Checks{"Checks + preview<br/>deploy green?"}
  Checks -->|no| Fix["Fix on the branch<br/>push, loop back to PR"]
  Checks -->|yes| MergePrev["Merge to preview<br/>comment back on issue"]:::accent
  MergePrev --> Promo["Promotion PR to main<br/>release label + Closes n"]
  Promo --> Prod(["Production live"]):::primary
  Prod --> Observe["Dashboard observes<br/>PRs, issues, previews, insights"]
  Observe --> Triage["Triage<br/>stale / untriaged queue hygiene"]
  Triage -.->|next todo| IssueNext["Issue<br/>(next cycle)"]:::accent
```

Two design choices shape the whole loop. First, there are **two merge gates**: features merge to an
integration branch (`preview`), where every PR gets a deployed preview environment; only a batched
promotion PR merges `preview` into `main`. Proving work and releasing work are different events.
Second, the loop is closed by **observation**, not by merging: production deploys from `main`, and
the dashboard keeps watching PRs, issues, previews, and quotas — its hygiene insights feed the next
round of triage.

## 2. Capture: issues are the queue

Anything that will not finish inside the change already in flight becomes an issue, in the same
session it surfaces — a requirement from chat, a follow-up noticed during review, a bug I am not
fixing today, a decision waiting on credentials. Leaving it only in a chat message or a PR comment
is how work evaporates.

Issues are filed from three templates (feature, bug, todo; blank issues are disabled) and every
issue carries:

- exactly **one** `type:*` label — `type:feature`, `type:bug`, `type:chore`, or `type:docs`;
- an `area:<surface>` label when the surface is clear (`area:ui`, `area:dev-dashboard`, …);
- acceptance criteria as a checklist, plus how completion will be verified.

Before filing, I check the existing queue — the dashboard API (`GET /api/issues`) is the fastest way
— and update the matching issue instead of creating a duplicate. Untriaged issues (no labels) and
stale ones (no update in 30+ days) are flagged back to me as dashboard insights, so the queue
corrects itself instead of rotting silently.

## 3. Connect both ways: labels and links

An issue and the PRs implementing it are one unit of work seen from two sides, so the connection is
maintained in **both** directions:

- **PR → issue:** the PR body carries `Refs #<n>` (into `preview`) or `Closes #<n>` (promotion into
  `main`), the branch is named for the issue scope, and the PR **mirrors the issue's labels**.
- **Issue → PR:** GitHub automatically cross-references the issue timeline, and I also comment on
  the issue when the PR opens ("Implementing in PR #N") and again when it lands in `preview`
  ("closes at promotion") — so the issue reads as an accurate status page.
- Many-to-many is normal: one issue may take several PRs, and one PR may deliver several issues.
  Before merging, every referenced issue's criteria must be addressed; before closing an issue, its
  linked PRs must actually be on `main`.

```mermaid
flowchart LR
  Issue["Issue<br/>type:feature + area:ui"] -->|Refs n + same labels| PR["PR<br/>mirrored labels"]:::accent
  PR -->|cross-reference + status comments| Issue
```

The promotion PR is the exception that proves the vocabulary: instead of a `type:*` label it carries
`release`, and its body lists `Closes #<n>` for every issue fully delivered by the batch — which is
what lets GitHub close them on merge, and only then.

## 4. Prove on preview, merge to preview

A PR targeting `preview` earns its merge with green required checks plus a deployed preview — each
app gets a per-branch URL, and bot comments attach Lighthouse scores — verified against the real
preview deployment, not just unit tests. `Refs` (not `Closes`) is used here on purpose: merging into
a non-default branch does not close issues, so the queue stays honest about what production contains
until promotion.

## 5. Promote, close, release

Promotion is batched: one `preview` → `main` PR (`release` label) carries everything that landed
since the last promotion, closes its issues with `Closes #<n>`, and only then do production deploys
run. Versioning is asynchronous by design — deploys embed a dry-run-resolved version at build time,
while the Changesets version PR bumps `package.json` files and changelogs afterwards. Shipping never
waits for bookkeeping, and bookkeeping never blocks shipping.

## 6. Observe, then loop back

The dashboard is the sensor on this loop. It joins live GitHub state (open PRs and their checks,
open issues) with live Cloudflare state (workers, D1, R2, Pages per branch), and derives insights
that exist nowhere as documents: failing checks, D1 quota pressure, orphaned preview groups whose PR
closed, PRs without previews — and now queue hygiene, untriaged and stale issues. Resource groups
carry an explicit lifecycle in the data, not just a UI tag: production and shared-preview groups are
**permanent** (they exist independent of any PR and are never cleanup targets), while per-branch
groups are ephemeral previews tied to their PR.

Because the same data is exposed machine-readably — canonical JSON, Markdown negotiation for agents,
OpenAPI, `llms.txt`, ETags — I (or an agent) start each cycle by reading the queue from the API,
pick the next todo, and the loop turns again: capture, prove, promote, observe, triage.

## Key takeaways

- **Issues are durable intent; chats and PR comments are not.** If it matters later, it is an issue
  with acceptance criteria.
- **Two gates, two meanings of "done":** merge to `preview` means _proven_, merge to `main` means
  _shipped and closable_ — `Refs` vs `Closes` encodes exactly that.
- **Labels are one shared vocabulary** across issues and PRs (`type:*`, `area:*`, `release`), so the
  queue, its implementation, and the dashboard all filter the same way.
- **Close the loop with observation.** The dashboard's derived insights are the feedback edge in the
  diagram — stale queues and orphaned previews surface as data, not surprises.
