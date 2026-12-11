# Cat Gallery

Static, read-only photo gallery for the cat photos. It reuses the `apps/image-gallery` frontend
(copied here so the migrated app stays untouched) plus the `@ilovecode33/image-gallery-r2`
data-source plugin: photos live in Cloudflare R2 as content-addressed WebP variants, and the app
reads a single `manifest.json`. There is no backend at runtime.

## Deploy (one time)

1. Create the bucket and copy `.env.example` to `.env` with R2 credentials and the bucket's public
   base URL (custom domain):

   ```sh
   bunx wrangler r2 bucket create cat-gallery
   ```

2. Upload photos (local script, keeps the keys): reads EXIF time for ordering, strips EXIF/GPS and
   location data, writes 640/1280/2400 WebP variants plus `manifest.json`:

   ```sh
   bun scripts/upload-to-r2.mjs /path/to/photos
   bun scripts/upload-to-r2.mjs /path/to/photos --dry-run --out /tmp/manifest.json
   ```

   Captions are optional: `captions.json` next to the script, keyed by file name or source hash.
   Object keys derive from each variant's own SHA-256, so re-running replaces stale variants of
   changed photos.

3. Build and deploy the Worker (serves the SPA and `/api/gallery.json`; images load straight from
   the bucket's public domain):

   ```sh
   VITE_GALLERY_MANIFEST_URL=/api/gallery.json bunx vite build
   bunx cf deploy
   ```

## Local development

Run the upload script with `--dry-run` to produce a manifest, serve it with any static server, and
point the app at it:

```sh
VITE_GALLERY_MANIFEST_URL=http://localhost:8787/gallery.json bunx vite dev
```

The gallery is read-only: no WebSocket, no mutations. Internal controls (`/control`, `/photos`,
`/settings`) are not reachable.
