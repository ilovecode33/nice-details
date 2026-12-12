---
"@ilovecode33/ui-landing": patch
---

Add a Three.js hero backdrop to the landing page: two translucent wave ribbons and drifting
flat-shaded primitives in a lazily loaded canvas layer behind the hero type. Colours are read from
the --accent and --text-dim tokens, so the scene follows the active theme and accent; with
`prefers-reduced-motion` it renders a single still frame, and the CSS ambient gradient remains the
fallback when WebGL is unavailable.
