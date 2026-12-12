---
"@ilovecode33/image-gallery-r2": patch
"@ilovecode33/photo-wall": patch
"@ilovecode33/cat-gallery": patch
---

Serve right-sized images on the display wall: the manifest now exposes a `srcset` across the
thumb/wall/full WebP variants, PhotoWall passes per-frame `sizes` (frame width × TILE_VW) so tiles
download candidates matching their on-screen size, and the spotlight presentation modes offer
`srcset` at `100vw` with high fetch priority for the current photo. Previously every tile downloaded
the 1280px wall variant regardless of its on-screen size (~3× oversize on mobile), competing with
first paint and causing decode jank during the pan; local mock measurements (30 photos) show worst
frame time dropping from 332ms to ~17ms and total image bytes falling sharply when tiles pick the
640px candidate. The same release hardens manifest compatibility: readers tolerate newer manifest
versions best-effort (degraded rendering with per-variant fallbacks) instead of refusing them, per
the additive-only wire contract in `@ilovecode33/image-gallery-r2`.
