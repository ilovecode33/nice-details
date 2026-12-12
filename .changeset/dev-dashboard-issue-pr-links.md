---
"@ilovecode33/dev-dashboard": minor
---

Link issues and PRs in both directions across the dashboard API, UI, and Markdown rendering:
`pullRequests[].linkedIssueNumbers` is parsed from PR bodies
(`Refs`/`Closes`/`Fixes`/`Resolves #<n>`, sorted and deduped), and `issues[].linkedPrNumbers`
carries the reverse for open issues. Free-text `?q=` search matches linked numbers (`?q=%23204`),
stale cached payloads are backfilled with empty arrays by `normalizeSummary`, and the OpenAPI
schemas / llms.txt semantics document the new required fields. The UI shows 44pt linked-issue chips
under PR titles and linked-PR chips under issue titles; Markdown tables gain "Linked issues" /
"Linked PRs" columns.
