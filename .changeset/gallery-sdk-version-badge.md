---
"@ilovecode33/image-gallery-r2": patch
"@ilovecode33/cat-gallery": patch
---

Expose `./package.json` from `@ilovecode33/image-gallery-r2` and show the SDK's version in
cat-gallery's version badge: the discreet bottom-right marker on the display now reads the SDK
version from the SDK's own `package.json` (single source of truth, updated by Changesets releases)
instead of the app's build version, so it always names the gallery-viewing SDK build that is live.
