---
"@ilovecode33/ui": patch
---

Fix `DockNavigation` link dragging and post-release flicker:

- Disable native HTML5 link dragging (`draggable={false}` and `dragstart` prevention) on
  `DockNavigation` anchor items so mouse-dragging switches routes instead of dragging the URL.
- Hold an optimistic target seat in `useSegmentPillDrag` while a controlled host commits the new
  `value` (such as React Router's `startTransition`), preventing a 1-frame snap back to the start
  slot on release.
