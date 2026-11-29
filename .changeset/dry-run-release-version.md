---
"@ilovecode33/blog": patch
"@ilovecode33/okr-web": patch
"@ilovecode33/ai-rules": patch
---

Resolve `PUBLIC_APP_VERSION` at build time via a non-mutating Changesets dry-run
(`changeset status --output`), and deploy production pushes to `main` directly without waiting for
`release.yml` to merge the version-bump PR.
