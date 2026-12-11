---
"@ilovecode33/blog": patch
"@ilovecode33/editor-app": patch
"@ilovecode33/ui-tokens": patch
---

Bring `blog`, `editor-app`, and `ui-tokens` in line with the ai-rules audit: blog gains scroll
restoration, contextual Back with canonical fallback, and a `<Breadcrumb>` trail on articles, and
drops its `:global(body)` layout hack and stale first-paint-only theme handling; the editor adopts
the shared design tokens (44pt toolbar targets, focus rings, reduced-motion guards, runtime theme
toggle using the shared theme constants) and gains its first unit tests; `ui-tokens` gains colocated
specs for its accent generators and Swift/JSON token output.
