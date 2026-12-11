---
"@ilovecode33/cat-gallery": patch
"@ilovecode33/image-gallery-r2": patch
---

Move playback-speed control from the display page to the admin console, as a server-side gallery
setting: the admin settings form now has a speed slider (0.25×–3×) saved through
`PUT /api/admin/settings`, stored in D1, delivered to `/show` via the manifest (`speed` field,
clamped on read/write), and applied by the gallery context to the Presentation/photo-wall pan. This
makes the setting work across devices (admin on a phone/computer, display on a TV) instead of only
within one browser's localStorage. The `/show` slider and local speed storage are removed.
Manifest/config `speed` is optional in `@ilovecode33/image-gallery-r2` for older manifests.
