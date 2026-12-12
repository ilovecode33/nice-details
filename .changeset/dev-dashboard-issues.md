---
"@ilovecode33/dev-dashboard": minor
---

Surface open GitHub issues (the requirements/todo work queue) in the dashboard: new `issues` section
in `/api/summary` (PR-shaped entries excluded by the Worker) and a focused `GET /api/issues`
endpoint with `?label=`/`?author=`/`?q=` filters, OpenAPI/llms.txt coverage, an "Open issues" UI
section with label badges, Markdown rendering, and derived insights (`untriaged-issues`,
`stale-issues`). The issues fetch degrades independently as `issuesError`. Also establishes the
issues-as-workflow process in the ai-rules (`09-issues-workflow.md`, AGENTS.md, git-workflow
cross-reference) with GitHub issue templates (feature/bug/todo) requiring `type:*` labels and
acceptance criteria.
