---
"@ilovecode33/blog": patch
"@ilovecode33/editor-app": patch
"@ilovecode33/okr-realtime": patch
"@ilovecode33/okr-web": patch
"@ilovecode33/ui-landing": patch
"@ilovecode33/ai-rules": patch
"@ilovecode33/app-updates": patch
"@ilovecode33/editor-core": patch
"@ilovecode33/okr-shared": patch
"@ilovecode33/persistence": patch
"@ilovecode33/photo-wall": patch
"@ilovecode33/state-machine": patch
"@ilovecode33/ui": patch
"@ilovecode33/ui-core": patch
"@ilovecode33/ui-tokens": patch
"@ilovecode33/ui-types": patch
---

Format every workspace with `bun fmt` instead of Prettier: `bunfig.toml` holds the formatter
settings (100 columns, wrapped prose), `.prettierignore` lists generated files, `bun run format` /
`check:format` replace `format:md`, and `check:md` runs the format check plus markdownlint. No
runtime behavior changes; each workspace is bumped because its sources were reformatted.
