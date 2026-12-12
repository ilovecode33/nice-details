# @ilovecode33/image-gallery-r2

## 0.1.4

### Patch Changes

- ed43455: Serve right-sized images on the display wall: the manifest now exposes a `srcset` across
  the thumb/wall/full WebP variants, PhotoWall passes per-frame `sizes` (frame width × TILE_VW) so
  tiles download candidates matching their on-screen size, and the spotlight presentation modes
  offer `srcset` at `100vw` with high fetch priority for the current photo. Previously every tile
  downloaded the 1280px wall variant regardless of its on-screen size (~3× oversize on mobile),
  competing with first paint and causing decode jank during the pan; local mock measurements (30
  photos) show worst frame time dropping from 332ms to ~17ms and total image bytes falling sharply
  when tiles pick the 640px candidate. The same release hardens manifest compatibility: readers
  tolerate newer manifest versions best-effort (degraded rendering with per-variant fallbacks)
  instead of refusing them, per the additive-only wire contract in `@ilovecode33/image-gallery-r2`.

## 0.1.3

### Patch Changes

- 47a6384: Stop strongly caching the gallery manifest and revalidate it live instead. The manifest
  endpoint now serves `Cache-Control: public, max-age=0, must-revalidate` with a content-hash ETag
  (excluding `generatedAt`), answering conditional requests with a bodyless 304 — the previous
  `max-age=60, stale-while-revalidate=86400` let browsers serve a stale disk-cached manifest. The
  `/show` gallery context now revalidates every 15s via a new `forceRefresh` option on the r2
  source's `fetchConfig`/`fetchPlaylist`, applying uploads, purges, and settings changes without a
  manual reload and skipping state updates when nothing changed.

## 0.1.2

### Patch Changes

- 200369c: Move playback-speed control from the display page to the admin console, as a server-side
  gallery setting: the admin settings form now has a speed slider (0.25×–3×) saved through
  `PUT /api/admin/settings`, stored in D1, delivered to `/show` via the manifest (`speed` field,
  clamped on read/write), and applied by the gallery context to the Presentation/photo-wall pan.
  This makes the setting work across devices (admin on a phone/computer, display on a TV) instead of
  only within one browser's localStorage. The `/show` slider and local speed storage are removed.
  Manifest/config `speed` is optional in `@ilovecode33/image-gallery-r2` for older manifests.
- 705a33f: Expose `./package.json` from `@ilovecode33/image-gallery-r2` and show the SDK's version
  in cat-gallery's version badge: the discreet bottom-right marker on the display now reads the SDK
  version from the SDK's own `package.json` (single source of truth, updated by Changesets releases)
  instead of the app's build version, so it always names the gallery-viewing SDK build that is live.

## 0.1.1

### Patch Changes

- b5f4928: Add an independent static cat gallery app (`apps/cat-gallery`, port 3203) for Cloudflare
  deployments, separate from the migrated realtime `apps/image-gallery`: photos are compressed
  locally by `scripts/upload-to-r2.mjs` (EXIF/GPS stripped, WebP variants keyed by content hash) and
  uploaded to R2, while the read-side manifest strategy lives in the new
  `@ilovecode33/image-gallery-r2` plugin package (`GallerySource` + manifest types). The Worker in
  `apps/cat-gallery/worker/` serves the SPA plus `/api/gallery.json` — no Rust backend, no upload
  endpoint.
- Updated dependencies [c2ee9eb]
  - @ilovecode33/image-gallery-shared@0.1.1
