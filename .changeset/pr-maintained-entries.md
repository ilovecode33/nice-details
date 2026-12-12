---
"@ilovecode33/repo-rules": patch
---

Require every PR to carry a maintained entries comment: add `.github/pull_request_template.md` (with
the `Entries in this PR (maintained)` section plus linking/verification prompts), document the
post-and-maintain protocol in the issues workflow (`09-issues-workflow.md`), git workflow, and
`AGENTS.md`, and enforce the template's existence and required markers with a new `pr-template`
checkpoint in `check:rules`.
