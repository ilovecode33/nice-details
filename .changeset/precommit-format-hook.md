---
"@ilovecode33/repo-rules": patch
---

Add a `pre-commit` git hook that auto-formats staged files with Oxfmt (and restages them), so
`check:format` can no longer fail CI on formatting alone; `pre-push` additionally re-runs the fast
format/lint/markdown gates locally (full tests/e2e stay in CI). A new `precommit-format-hook` rule
in the workspace-conventions checkpoint guarantees the hook file stays present and Oxfmt-based.
