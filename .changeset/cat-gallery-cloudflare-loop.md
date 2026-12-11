---
"@ilovecode33/cat-gallery": patch
---

Close the Cloudflare loop for the cat gallery: the Worker now serves the SPA plus a D1-generated
manifest (`/api/gallery.json`), content-addressed WebP variants from R2 (`/v1/*`), and a
token-protected admin API (`/api/admin/*`) for upload, edit, trash/restore/purge, and gallery
settings (photos + settings tables in `migrations/0001_init.sql`). A new web admin page at `/admin`
converts photos in the browser (640/1280/2400 WebP, EXIF/GPS stripped, originals archived
privately); the legacy `/control` and `/upload` routes redirect there. The bulk script gains an
`--api <worker-url>` mode that posts folders straight to the Worker (direct-to-R2 stays as a legacy
fallback), and the superseded local upload server is removed.
