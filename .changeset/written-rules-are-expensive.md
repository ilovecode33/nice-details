---
"@ilovecode33/repo-rules": patch
---

Add the "written rules are expensive" principle (poteto pyramid) as
`04-written-rules-are-expensive.md` in ai-rules: classify every new rule as executable-first
(checkpoint/test/lint/template), with prose reserved for rationale and judgment, plus an audited
inventory of current executable coverage. The first newly converted invariant is the
`issue-templates` checkpoint, which enforces the issues-workflow forms (feature/bug/todo templates
applying their `type:*` labels, blank issues disabled) in `check:rules`.
