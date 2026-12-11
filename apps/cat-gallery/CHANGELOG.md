# @ilovecode33/cat-gallery

## 0.1.2

### Patch Changes

- cc66ed5: Unify Cloudflare deploys on a single API token: the Worker workflows (`deploy-blog-api`,
  `deploy-okr-realtime`, `deploy-cat-gallery`) now use the `CLOUDFLARE_API_TOKEN` repository secret
  instead of a separate `CLOUDFLARE_WORKERS_API_TOKEN`, matching the Pages workflows. The token
  carries the union of scopes (Pages, Workers Scripts, Durable Objects, D1, and R2 edit); the old
  secret can be deleted once this lands.

## 0.1.1

### Patch Changes

- 2bf3da2: Split cat-gallery deployment into CI test and production: CI gains a dedicated
  `cat-gallery-worker` job (typecheck/build/test, `wrangler deploy --dry-run`, and a local
  closed-loop smoke test via `scripts/smoke-test.sh`), and a new `deploy-cat-gallery.yml` production
  workflow ships `main` only — building with `VITE_GALLERY_MANIFEST_URL=/api/gallery.json`, ensuring
  the R2 buckets, deploying the Worker, applying D1 migrations remotely, and optionally syncing
  `ADMIN_TOKEN` from the `CAT_GALLERY_ADMIN_TOKEN` repository secret.
- 990fc22: Close the Cloudflare loop for the cat gallery: the Worker now serves the SPA plus a
  D1-generated manifest (`/api/gallery.json`), content-addressed WebP variants from R2 (`/v1/*`),
  and a token-protected admin API (`/api/admin/*`) for upload, edit, trash/restore/purge, and
  gallery settings (photos + settings tables in `migrations/0001_init.sql`). A new web admin page at
  `/admin` converts photos in the browser (640/1280/2400 WebP, EXIF/GPS stripped, originals archived
  privately); the legacy `/control` and `/upload` routes redirect there. The bulk script gains an
  `--api <worker-url>` mode that posts folders straight to the Worker (direct-to-R2 stays as a
  legacy fallback), and the superseded local upload server is removed.
- b5f4928: Add an independent static cat gallery app (`apps/cat-gallery`, port 3203) for Cloudflare
  deployments, separate from the migrated realtime `apps/image-gallery`: photos are compressed
  locally by `scripts/upload-to-r2.mjs` (EXIF/GPS stripped, WebP variants keyed by content hash) and
  uploaded to R2, while the read-side manifest strategy lives in the new
  `@ilovecode33/image-gallery-r2` plugin package (`GallerySource` + manifest types). The Worker in
  `apps/cat-gallery/worker/` serves the SPA plus `/api/gallery.json` — no Rust backend, no upload
  endpoint.
- Updated dependencies [b5f4928]
- Updated dependencies [c2ee9eb]
  - @ilovecode33/image-gallery-r2@0.1.1
  - @ilovecode33/image-gallery-shared@0.1.1
  - @ilovecode33/photo-wall@0.3.6
