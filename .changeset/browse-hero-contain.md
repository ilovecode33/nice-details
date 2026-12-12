---
"@ilovecode33/cat-gallery": patch
---

Desktop browse hero no longer crops the featured photo: the two-column banner now sizes the photo
pane by the photo's own aspect ratio at a fixed 420px height (`object-fit: contain`), so portrait
photos show whole beside the info panel instead of being cover-cropped or letterboxed into dead side
space.
