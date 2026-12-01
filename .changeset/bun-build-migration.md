---
"@ilovecode33/ai-rules": patch
"@ilovecode33/app-updates": patch
"@ilovecode33/blog": patch
"@ilovecode33/editor-app": patch
"@ilovecode33/editor-core": patch
"@ilovecode33/md-render": patch
"@ilovecode33/okr-shared": patch
"@ilovecode33/okr-web": patch
"@ilovecode33/persistence": patch
"@ilovecode33/photo-wall": patch
"@ilovecode33/state-machine": patch
"@ilovecode33/ui": patch
"@ilovecode33/ui-core": patch
"@ilovecode33/ui-landing": patch
"@ilovecode33/ui-tokens": patch
"@ilovecode33/ui-types": patch
---

Replace Rslib and Rsbuild with Bun (`scripts/bun-build-lib.ts` and `scripts/bun-build-app.ts`)
across every library and frontend app, consolidate CI workflows (`verify` + `e2e` in `ci.yml`), add
an external dependency update rule in `packages/ai-rules`, and update open-source notices and
repository docs accordingly.
