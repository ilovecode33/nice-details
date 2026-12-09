---
"@ilovecode33/ui": patch
---

Mount portaled overlays (`Sheet`, `AlertDialog`, `ActionSheet`, `Toast`, `PhotoViewer`) inside a
dedicated `document.body > [data-ui-portal-root]` carrying `UIFoundation`'s base class so
`user-select: none` (and text selection inside form controls) remains active on portaled dialogs and
sheets.
