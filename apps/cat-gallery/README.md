# Cat Gallery

Photo gallery for the cat photos, deployed as one Cloudflare Worker: the SPA, a D1-generated
manifest (`/api/gallery.json`), and a token-protected admin API (`/api/admin/*`) live in `worker/`;
photos are content-addressed WebP variants in R2 (`cat-gallery` bucket), originals in a private
bucket (`cat-gallery-originals`). Image processing happens on the client — the web admin page at
`/admin`, or the local bulk script — so no paid image-transformation plan is needed, and encoding
through canvas/sharp strips EXIF/GPS by construction. D1 is the single source of truth: the manifest
is generated from catalog rows, never from a hand-written `manifest.json`.

## Why D1, and does the free tier cover it?

The catalog cannot live in a `manifest.json` blob: the web admin and the bulk script would overwrite
each other's read-modify-write and lose entries. D1 gives the properties a catalog needs — a
`UNIQUE(source_hash)` constraint so re-uploading an original deduplicates, indexes on `deleted_at`
(trash) and `taken_at` (ordering), and one transactional row per photo. R2 stores only bytes.

Yes — Workers Free includes D1, and a personal gallery uses a tiny fraction of it (per
[Cloudflare's D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) as of 2026):

| Free-plan limit | Amount                                 | This gallery                                                                                             |
| --------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Rows read       | 5M / day                               | One manifest generation scans the photos table (~1 row/photo); even 1,000 photos × 1,000 views/day is 1M |
| Rows written    | 100K / day                             | Writes happen only on admin actions (upload/edit/trash)                                                  |
| Storage         | 5 GB per account (500 MB per database) | A few hundred bytes per photo row                                                                        |

Free daily limits are hard caps since 2026-09-01 (queries error until the UTC midnight reset; stored
data is unaffected), but the Workers Free request limit (100K/day) binds long before D1 does.

## Auth: gatekeeper passkeys, token fallback

Browser sign-in is session-cookie based (HttpOnly, 30 days), minted three ways:

- **Auth gatekeeper portal (primary)** — `@ilovecode33/auth-gatekeeper` owns passkey registration
  and verification (credentials bound to the portal origin). The `/admin` gate's passkey button
  sends you there; the portal redirects back with a one-time code to `/auth/callback`, this Worker
  exchanges it server-to-server and sets the cookie. Portal pairing is per-environment: the deploy
  workflow injects `AUTH_GATEKEEPER_URL` / `VITE_AUTH_PORTAL_URL` for the environment being built
  (production portal for production builds, localhost in CI smoke), with a workers.dev
  sibling-derivation fallback — no portal URL is hardcoded in source.
- **Recovery/script token** — the Worker `ADMIN_TOKEN` secret remains the machine credential: use it
  as a Bearer/`x-admin-token` header from scripts (the bulk upload script), or exchange it once via
  `POST /api/admin/session` for a session cookie. The `/admin` gate only shows a token form when no
  portal URL resolves (local development); deployed environments are passkey-only in the UI, with
  the token endpoint kept for scripts and break-glass recovery. Enrolling the first passkey uses the
  portal's own recovery token.

Frontend logging/telemetry uses the repo-standard `@ilovecode33/logger` + `@ilovecode33/telemetry`
stack (`src/telemetry.ts`, same wiring as ui-landing/okr-web): console output in development, and
errors/page-views/events forwarded to PostHog in deployed environments when the
`PUBLIC_POSTHOG_KEY`/`PUBLIC_POSTHOG_HOST` build vars are set. The Worker logs through the same
logger to Workers Logs (`bunx cf observability tail --worker cat-gallery`). The gallery data
provider (manifest/jobs/version polling) is scoped to the `/show` route only, so the admin page
makes no gallery requests.

Cookie-authenticated mutations require a same-origin `Origin` (CSRF guard); Bearer requests are
exempt. Until `AUTH_GATEKEEPER_CLIENT_SECRET` (and the portal's matching `APP_SECRET_CAT_GALLERY`)
are set, the callback returns 503 and passkey sign-in cannot complete — token sign-in still works.

## CI test vs production deploy (this repo)

Deployment is split in two, mirroring the other apps:

- **CI test** — the `cat-gallery-worker` job in `.github/workflows/ci.yml` runs on every PR and push
  to `main` (when cat-gallery is affected): typecheck/build/test, `cf deploy --dry-run`, and
  `scripts/smoke-test.sh`, which boots both workers via `cf dev` and verifies the whole closed loop
  (401 without token, `--api` upload, D1 manifest, variant serving, trash/restore/purge) against
  local D1/R2. Nothing is deployed.
- **Production** — `.github/workflows/deploy-cat-gallery.yml` runs only on pushes to `main` (plus
  manual `workflow_dispatch`): builds with `VITE_GALLERY_MANIFEST_URL=/api/gallery.json`, ensures
  the two R2 buckets exist, deploys the Worker, applies D1 migrations `--remote`, and — when the
  `CAT_GALLERY_ADMIN_TOKEN` repository secret is set — supplies it to the Worker at deploy time via
  `--secrets-file`. Required repository secrets: `CLOUDFLARE_API_TOKEN` (the repo-wide unified
  deploy token: Pages, Workers Scripts, D1, and R2 edit) and `CLOUDFLARE_ACCOUNT_ID`. Without the
  token the workflow builds, warns, and skips the deploy.

## Deploy your own (one time)

Account-side resources are provisioned by `cf deploy`; set the admin secret afterwards:

```sh
bunx cf r2 buckets create --name cat-gallery
bunx cf r2 buckets create --name cat-gallery-originals
VITE_GALLERY_MANIFEST_URL=/api/gallery.json bunx cf build
bunx cf deploy
# database id from `bunx cf d1 list`, then:
bunx cf d1 migrations apply <database-id> --dir migrations
printf '%s' "<your-admin-token>" | bunx cf workers secrets update ADMIN_TOKEN --worker cat-gallery --type secret_text
```

Then open `https://<your-worker>/admin`, enter the token, and upload. Moving variants to a custom
domain later only requires setting `PUBLIC_BASE_URL` in `cloudflare.config.ts` — object keys stay
the same. Without it, the Worker itself serves variants at `/v1/*`.

## Upload photos

**Web admin (day to day):** open `/admin` on the deployed site, enter the token, and pick or drop
images. Each photo is converted in the browser (orientation baked in, EXIF/GPS stripped,
640/1280/2400 WebP variants via stepwise downscale, encoded in parallel); the variants are posted
first through a concurrency-limited request pool so the photo goes live in the gallery as soon as
they land, and the original file is attached afterwards in the background
(`POST /api/admin/photos/:id/original`). WebP encoding uses the shipped WASM libwebp codec
(`@jsquash/webp`, in a dedicated worker with main-thread and native-canvas fallbacks) because
Safari's canvas has no WebP encoder at all — it silently returns PNG — so without it the web admin
could not run in Safari. HEIC only decodes in Safari-class browsers; elsewhere the page shows a
clear per-file error — use the bulk script below for those. The admin page also edits
titles/descriptions/tags, moves photos to trash / restores / permanently purges them (purge is a
two-step confirm), and edits the gallery title/subtitle and the display-wall playback speed (the
speed slider lives here in the admin settings; `/show` applies the stored value from the manifest).

**Bulk script (whole folders, HEIC anywhere):** get the photos into one folder tree — from the macOS
Photos app: open the cat's album (or People & Pets), select the photos, then **File → Export →
Export Unmodified Originals…** into e.g. `~/Pictures/cat`. Camera cards can go in the same tree —
the script walks it recursively in one run. HEIC/HEIF originals are supported (decoded via sharp,
with macOS `sips` as fallback); Live Photo `.mov` companions and Android motion-photo videos are
counted and skipped, so the gallery shows the still key frame. The script reads EXIF time for
ordering and writes the same WebP variants, then posts each photo to the Worker:

```sh
export ADMIN_TOKEN=...   # the same token as the server secret
bun scripts/upload-to-r2.mjs ~/Pictures/cat --api https://<your-worker>
bun scripts/upload-to-r2.mjs ~/Pictures/cat --dry-run --out /tmp/manifest.json
```

Captions are optional: `captions.json` in the photos folder, keyed by file name or source hash.
Object keys derive from each variant's own SHA-256, so re-running replaces stale variants of changed
photos, and re-posting the same original is deduplicated by the Worker.

## Local development

`cf dev` runs the frontend and the Worker (API + local D1/R2) in one Vite dev server via the
Cloudflare Vite plugin:

```sh
bunx cf d1 migrations apply <database-id from cloudflare.config.ts> --local --dir migrations
printf 'ADMIN_TOKEN=dev-token\n' > .dev.vars   # gitignored; delete when done
VITE_GALLERY_MANIFEST_URL=/api/gallery.json bunx cf dev   # http://127.0.0.1:3203
```

Open `http://127.0.0.1:3203/admin` and sign in with `dev-token`. For a manifest-only preview without
the Worker, run the upload script with `--dry-run`, serve the file with any static server, and point
the app at it: `VITE_GALLERY_MANIFEST_URL=http://localhost:8787/gallery.json bunx vite dev`.

The public gallery (`/show`) is read-only: no WebSocket, no mutations. Management lives at `/admin`;
the legacy `/control` and `/upload` routes redirect there.
