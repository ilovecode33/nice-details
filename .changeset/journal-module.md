---
"@ilovecode33/ai-rules": patch
"@ilovecode33/editor-core": minor
"@ilovecode33/okr-shared": minor
"@ilovecode33/okr-web": minor
"@ilovecode33/query": minor
---

Add a Journal module and route to `okr-web` backed by `@ilovecode33/editor-core/react`
(`@lexical/react`) with a plugin-based atomic `DecoratorNode` inline OKR (Objective / Key Result)
reference mechanism, feature-switchable editor controls, ISO year-week badges, quarter period
filtering, schema-versioned `JournalEntry` persistence and sync in `@ilovecode33/okr-shared`, SWR
query prefetching, and a dev/PR test environment overlay.
