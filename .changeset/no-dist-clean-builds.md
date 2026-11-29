---
"@ilovecode33/editor-core": patch
"@ilovecode33/persistence": patch
"@ilovecode33/photo-wall": patch
"@ilovecode33/state-machine": patch
"@ilovecode33/ui-core": patch
"@ilovecode33/ui-tokens": patch
"@ilovecode33/ui-types": patch
---

Keep library builds in place (`--no-clean`) so a build running next to a dev watcher does not remove
`dist` and break app module resolution.
