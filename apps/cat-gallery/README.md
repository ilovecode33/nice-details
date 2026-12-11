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

2. Get the photos into one folder tree, then upload (local script, keeps the keys). From the macOS
   Photos app: open the cat's album (or People & Pets), select the photos, then **File → Export →
   Export Unmodified Originals…** into e.g. `~/Pictures/cat`. Camera cards can go in the same tree —
   the script walks it recursively in one run. HEIC/HEIF originals are supported (decoded via sharp,
   with macOS `sips` as fallback); Live Photo `.mov` companions and Android motion-photo videos are
   counted and skipped, so the gallery shows the still key frame. The script reads EXIF time for
   ordering, strips EXIF/GPS and location data, and writes 640/1280/2400 WebP variants plus
   `manifest.json`:

   ```sh
   bun scripts/upload-to-r2.mjs ~/Pictures/cat
   bun scripts/upload-to-r2.mjs ~/Pictures/cat --dry-run --out /tmp/manifest.json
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

### Upload page (local, no folder juggling)

Instead of exporting to a folder first, run the local upload server and drag files (or a whole
folder) onto the page — it saves them into `.uploads/` and runs the same script:

```sh
bun scripts/upload-server.mjs   # http://127.0.0.1:8788
```

Bound to loopback only: the R2 keys in `.env` never leave this machine, and the page is not part of
the deployed app. Files accumulate in `.uploads/`, so each run republishes the whole gallery and
already-uploaded variants are skipped by content hash.

## Local development

Run the upload script with `--dry-run` to produce a manifest, serve it with any static server, and
point the app at it:

```sh
VITE_GALLERY_MANIFEST_URL=http://localhost:8787/gallery.json bunx vite dev
```

The gallery is read-only: no WebSocket, no mutations. Internal controls (`/control`, `/photos`,
`/settings`) are not reachable.
