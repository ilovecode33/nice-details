---
"@ilovecode33/ui": minor
"@ilovecode33/blog": patch
"@ilovecode33/ui-landing": patch
"@ilovecode33/okr-web": patch
---

Show a CSS-only boot loader instead of a blank shell on a cold load. `@ilovecode33/ui/theme` gains
`createBootLoader()`, which returns the inline style plus the `attrs`/`children` for a `<div>`
sibling of `#root`: three pulsing dots in the themed text colour (tokens via `var(--text-dim, …)`
fallbacks, so they are right before the stylesheet arrives), hidden by
`#root:not(:empty) ~ #boot-loader` as soon as React mounts, and static under reduced motion. All
three apps inject it through Rsbuild `html.tags` next to the theme bootstrap script.
