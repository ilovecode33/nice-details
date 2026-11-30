---
"@ilovecode33/okr-web": patch
---

Compress the Settings page into one hairline-separated list per card, mirroring the blog's About
page: appearance, accent, and language share a single Preferences card, the three document links
collapse into one Documents card with row actions, and Install/About use label-and-control rows
instead of stacked fields. Rows get even vertical padding around their hairline (12 px block gap, 8
px row padding), and row actions cancel the button's inline padding so their labels line up with the
values and selects above. The page is ~32 % shorter on a phone (1652 px → 1126 px) and ~35 % shorter
on desktop; the removed row hints were unused copy, so their keys are gone in all locales.
