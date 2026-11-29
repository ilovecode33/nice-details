---
"@ilovecode33/ui": minor
"@ilovecode33/ui-landing": patch
"@ilovecode33/okr-web": patch
---

Make the floating navigation bar deform like a `Deformable` surface, driven by the same drag that
slides its pill. `useSegmentPillDrag` gains `deformTarget: 'pill' | 'surface'` (default `'pill'`, so
`Segmented` keeps its pill-owned deformation): with `'surface'` the dock's `useDeform` style — lean,
stretch/squash, press bloom — is applied to the outer `FloatingBar` surface through `surfaceStyle`
and `glowPulse`, and the pill only slides. A press anywhere on the bar now starts the deformation
(like the sync chip next to it), the pill drag still only starts on the selected item, the bar's
translate is subtracted from the pill's inner shift so the pill tracks the finger, and the surface
uses `touch-action: pan-y` and carries a transform only while dragging.
