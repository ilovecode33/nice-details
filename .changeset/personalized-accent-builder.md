---
"@ilovecode33/ui-tokens": minor
"@ilovecode33/ui-types": minor
"@ilovecode33/ui": minor
"@ilovecode33/okr-web": minor
"@ilovecode33/ui-landing": minor
"@ilovecode33/blog": minor
---

Add a personalized accent color builder to `AccentSwitcher`. Selecting the personalized option opens
a guided four-question modal (`PersonalizedAccentSheet`) that generates a WCAG AA contrast-safe
light and dark accent palette with live preview and confirmation, and prompts to either use the
saved personalized color or regenerate a new one on subsequent opens.

Also extract the reusable `Watermark` component into `@ilovecode33/ui` (adopted by `okr-web`'s
`TestEnvBanner` and showcased in `ui-landing`) and remove the trailing period after version strings
in `okr-web` Settings.
