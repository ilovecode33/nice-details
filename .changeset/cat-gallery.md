---
"@ilovecode33/cat-gallery": patch
"@ilovecode33/image-gallery-r2": patch
---

Add an independent static cat gallery app (`apps/cat-gallery`, port 3203) for Cloudflare
deployments, separate from the migrated realtime `apps/image-gallery`: photos are compressed locally
by `scripts/upload-to-r2.mjs` (EXIF/GPS stripped, WebP variants keyed by content hash) and uploaded
to R2, while the read-side manifest strategy lives in the new `@ilovecode33/image-gallery-r2` plugin
package (`GallerySource` + manifest types). The Worker in `apps/cat-gallery/worker/` serves the SPA
plus `/api/gallery.json` — no Rust backend, no upload endpoint.
