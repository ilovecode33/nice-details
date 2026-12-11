---
"@ilovecode33/ui-landing": patch
---

Split the two oversized `ui-landing` stylesheets into imported parts per the minimum-granularity
rule: `app.css` (330 lines) into `appHero.css` + `appPhotoWall.css`, and
`ComponentReference.module.css` (557 lines, shared by ten files) into `referenceShell.css` +
`referencePreview.css` + `referenceProps.css` imported in original order by the module file.
Verified in the build output that all scoped class mappings survive the split.
