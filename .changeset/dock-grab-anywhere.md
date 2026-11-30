---
"@ilovecode33/ui": minor
"@ilovecode33/ui-landing": patch
"@ilovecode33/okr-web": patch
---

Grab the dock's pill from anywhere. A press anywhere on the floating navigation bar now positions
the pill at the nearest slot under the finger before the same gesture continues as a drag, so moving
the selection no longer needs a click first or a drag that starts on the active pill.

`useSegmentPillDrag` gains `gestureOwner: 'internal' | 'external'` (default `internal`, so
`Segmented` keeps its pill-only drag) and exposes `gesture.start/move/end`. `FloatingBar` accepts
`axis`, `touchAction`, and `onGesture`, so the bar owns the single gesture while the pill rides it.
The collapse toggle stops its press from reaching the drag surface, and `GestureSnapshot` now
reports `pointerType` and `cancelled`.
