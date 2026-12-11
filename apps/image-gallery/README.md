# @ilovecode33/image-gallery

TV-style photo wall frontend: a fullscreen display (`/show`) driven by a second control console
(`/control`), both realtime over WebSocket. Built with Vite like the other apps in this monorepo;
the wall itself comes from `@ilovecode33/photo-wall` and the API types from
`@ilovecode33/image-gallery-shared`.

```bash
bunx turbo run dev --filter=@ilovecode33/image-gallery...   # port 3202
```

The dev server proxies `/api` (with WebSocket) and `/uploads` to the Rust backend in
`apps/image-gallery-api` (`API_TARGET`, default `http://localhost:3001`). Each build emits a
`/version.json` manifest that already-open tabs poll, so a new deployment hot-swaps without dropping
the fullscreen display.

## Static deployment on Cloudflare (e.g. a personal cat gallery)

The same frontend also runs against a static manifest instead of the Rust backend — no realtime, no
upload endpoint, no server to operate. The read-side strategy lives in the
[`@ilovecode33/image-gallery-r2`](../../../packages/image-gallery-r2/README.md) plugin package; this
app only wires it up when `VITE_GALLERY_MANIFEST_URL` is set (see `src/gallerySource.ts`):

1. **Upload photos locally** (compresses, strips EXIF/GPS, uploads WebP variants + `manifest.json`
   to R2):

   ```bash
   cp .env.example .env   # fill in the R2 S3 credentials + public base URL
   bun scripts/upload-to-r2.mjs ~/Pictures/cat --prefix cat/ --title 桂圓
   ```

   Add `--dry-run [--out manifest.json]` to preview the manifest without touching R2. An optional
   `captions.json` in the photos folder maps filenames (or full source hashes) to
   `{ title, description, tags }`. Each entry stores the source SHA-256 plus every variant's own
   content hash, and object keys derive from the variant hash — changing encode settings uploads new
   objects and deletes the stale ones. One gallery per bucket: `manifest.json` lives at the bucket
   root, `--prefix` only namespaces the image objects. Re-runs skip objects that already exist
   (content-hash keys).

2. **Build in static-manifest mode** (the Worker serves the manifest at `/api/gallery.json`, and `/`
   lands on the wall):

   ```bash
   VITE_GALLERY_MANIFEST_URL=/api/gallery.json bunx vite build
   ```

3. **Deploy** (create the bucket once, then deploy with the current `cf` CLI or Wrangler — both read
   `wrangler.toml`):

   ```bash
   bunx wrangler r2 bucket create image-gallery
   bunx cf deploy        # or: bunx wrangler deploy
   ```

   `worker/index.ts` serves the SPA assets and `/api/gallery.json` from the `GALLERY_BUCKET`
   binding. Point the bucket's public custom domain at the images; the browser loads them straight
   from there with immutable caching — they never pass through the Worker. In this mode the console
   routes still render, but every mutation fails with a read-only error; publishing changes is done
   by re-running the upload script.
