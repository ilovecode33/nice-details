---
"@ilovecode33/ui": minor
"@ilovecode33/ui-landing": patch
"@ilovecode33/okr-web": patch
---

Give the progress bar the translucent glass material. The track keeps the themed `--track` fill but
gains the glass hairline highlight and backdrop blur, and the fill uses the heavier accent glass
(`--seg-thumb-solid`, the same recipe as the Switch's on state) with an inset highlight and a soft
halo, so the bar reads as one glass capsule instead of two opaque rectangles. Without
`backdrop-filter` support the fill falls back to the plain accent. The public
`data-ui="progress-track"` slot uses the same recipe, so in-app inline progress bars match the
shared component.
