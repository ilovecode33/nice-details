# Drag deformation

Scope: every interactive surface that follows a pointer — buttons, chips, segmented pills, floating
bars and docks — across all apps and the `@ilovecode33/ui*` packages.

## What the effect is called

Use these names in code, commits, PRs, and issues. They are the vocabulary the tickets and rules
use.

| Term                                                        | Meaning                                                                                                                                                                                                                                                                              | Lives in                                                                  |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| **Elastic drag deformation** (“drag deformation”, “deform”) | A pressed surface follows the pointer with rubber-band resistance, stretches along the drag axis, squashes on the perpendicular axis, blooms from the press point, and springs back on release. This is the umbrella term — prefer it over “bounce”, “jiggle”, “jelly”, or “squish”. | `useDeform`, `Deformable`, `deformReducer`, `resist`, `--deform-*` tokens |
| **Press bloom**                                             | The radial glow that starts under the finger for the whole press and fades on release; part of the deformation, not a separate animation.                                                                                                                                            | `PressGlow`, `--glow-x` / `--glow-y`, the hook's `pulse`                  |
| **Pill slide** (magnetic seat)                              | The selection pill following a drag with a dead zone, breakaway curve, slot magnet, hard end clamps, a snap to the slot under the release point, and a rebound-free settle.                                                                                                          | `useSegmentPillDrag`, `weightedOffset`, `--spring-dur`                    |
| **Bar drag deformation**                                    | The dock/footer case: the elastic deformation lives on the **outer floating bar** while the pill only slides.                                                                                                                                                                        | `FloatingBar` `deform` / `axis` / `touchAction` / `onGesture`             |
| **Grab anywhere**                                           | Pressing anywhere on the dock bar places the pill at the nearest slot under the finger and keeps that press as the start of a drag; no click or “press the active pill first” step.                                                                                                  | `useSegmentPillDrag({ gestureOwner: 'external' })` + dock `gesture`       |
| **Gesture owner**                                           | Which surface runs the pointer gesture for a pill control: the hook itself (`internal`, press another slot = click) or an outer surface that reports `onGesture` (`external`, the dock bar).                                                                                         | `useSegmentPillDrag({ gestureOwner: 'internal' \| 'external' })`          |

The portable contract is `deformContract` in `@ilovecode33/ui-core`; its native counterpart is
`DragGesture + rubber-band + spring animation`.

## The effect contract

- [ ] **One pointer owner per gesture.** A surface that already owns pointer handlers must not be
      wrapped in another `Deformable`: two `setPointerCapture` calls fight and one gesture is lost.
      Pass the existing deform style/state to the other surface instead (`surfaceStyle`,
      `glowPulse`, `onGesture`).
- [ ] **Deform the element the user grabbed.** For a composite control, the outermost surface
      deforms and the inner element slides; the inner movement subtracts the outer translate so the
      grabbed element stays under the finger. A navigation dock also **grabs its pill at the press
      point** (nearest slot), so the drag can start anywhere on the bar — one press positions the
      pill and continues as a drag instead of requiring a click or a press on the active pill.
- [ ] **Stretch along the drag axis, squash paired with it.** No rotation or tilt. Anchor the
      transform on the edge opposite the pull so the far edge stays put.
- [ ] **Transform only while dragging.** At rest the element must stay in the normal flow, otherwise
      overlays (Select menus, popovers, halos) get clipped or re-stacked.
- [ ] **Press bloom comes from the pointer**, stays for the whole press, and is part of the same
      gesture state — never a one-shot flash.
- [ ] **Reduced motion turns the visual off**, not the interaction: no transform, no bloom, and
      ARIA/state stay identical.
- [ ] **Spring back with `--spring-dur` / `--ease`** and no overshoot; no stored excess at the ends,
      so release can never rebound.
- [ ] **Touch action follows the axis.** A horizontal drag surface uses `touch-action: pan-y` so the
      page still scrolls; the armed-drag scroll guard only applies while the gesture is active.
- [ ] **44 × 44 pt targets stay 44 × 44 pt.** The deformation is visual only; hit areas, focus
      rings, and keyboard activation are unchanged.

---

See also: [rule index](../README.md), [`01-floating-surfaces.md`](01-floating-surfaces.md) (where
the deformation sits on floating chrome), [`AGENTS.md`](../../../AGENTS.md).
