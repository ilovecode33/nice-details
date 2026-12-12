# Cat Gallery

Photo gallery for the cat photos, deployed as one Cloudflare Worker: the SPA, a D1-generated
manifest (`/api/gallery.json`), a token-protected admin API (`/api/admin/*`), and a remote MCP
endpoint (`/mcp`) for agent-driven management live in `worker/`; photos are content-addressed WebP
variants in R2 (`cat-gallery` bucket), originals in a private bucket (`cat-gallery-originals`).
Image processing happens on the client — the web admin page at `/admin`, or the local bulk script —
so no paid image-transformation plan is needed, and encoding through canvas/sharp strips EXIF/GPS by
construction. D1 is the single source of truth: the manifest is generated from catalog rows, never
from a hand-written `manifest.json`.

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

## Temporary API keys + MCP endpoint (agent-driven management)

Minting a key in `/admin` (under your passkey session) is the only step that needs a human.
Everything after that — uploading and managing photos — can be driven fully automatically by an AI
agent through MCP; the web UI is not needed again until a key expires or is revoked.

**Temporary API keys** (`cgk_…`, D1 table `admin_api_keys`, only SHA-256 hashes stored):

| Scope    | May                                              | May not                                  |
| -------- | ------------------------------------------------ | ---------------------------------------- |
| `upload` | `POST /api/admin/photos`, attach original, `/me` | everything else, incl. listing           |
| `manage` | upload + list/patch/trash/restore/settings       | purge, mint/revoke keys, session changes |

The primary `ADMIN_TOKEN` and a browser session remain full-strength (purge and key management
included). Keys expire 1 hour–1 year after minting (the `/admin` card offers 24 h / 7 d / 30 d / 90
d / 1 y), can be revoked from the same card (rows are kept for audit, with `last_used_at`), and are
shown exactly once at mint time. The same key also works with the bulk script
(`ADMIN_TOKEN=cgk_… bun scripts/upload-to-r2.mjs … --api …`; `upload` scope is enough there).

**Remote MCP endpoint** — `POST https://cat.ilovecode33.fyi/mcp` (stateless Streamable HTTP
JSON-RPC; `initialize` / `ping` / `tools/list` / `tools/call` only, no SSE stream). Auth is a Bearer
credential: an OAuth access token (below), a `cgk_…` key, or `ADMIN_TOKEN`. The MCP layer is a thin
API + auth wrapper over the admin catalog — it performs **no image processing** and exposes no purge
tool (permanent deletion stays in `/admin`, full-strength credentials only):

| Tool              | Scope  | Purpose                                                              |
| ----------------- | ------ | -------------------------------------------------------------------- |
| `upload_photo`    | upload | add one photo from a single compressed WebP artifact (base64 `data`) |
| `list_photos`     | manage | list photos (or trash) with metadata                                 |
| `update_photo`    | manage | patch title/description/tags                                         |
| `trash_photo`     | manage | move to trash (recoverable)                                          |
| `restore_photo`   | manage | restore from trash                                                   |
| `get_settings`    | manage | gallery title/subtitle/speed                                         |
| `update_settings` | manage | ditto (partial update)                                               |
| `get_auth_info`   | any    | report auth `via`/scope (never secret material)                      |

**OAuth authorization (automatic — no key copying).** The OAuth 2.0 authorization server lives in
the **auth-gatekeeper portal** (issuer `https://auth.ilovecode33.fyi` in production, built on
`@cloudflare/workers-oauth-provider`); this Worker is only the MCP resource server and validates
tokens over the existing gatekeeper service binding. OAuth-capable MCP clients therefore authorize
in the browser and save/refresh tokens themselves:

- Discovery: this origin serves the RFC 9728 protected-resource metadata
  (`GET /.well-known/oauth-protected-resource/mcp`); unauthenticated `/mcp` calls answer 401 with
  `WWW-Authenticate: Bearer resource_metadata="…"`, which is how MCP clients find the authorization
  server (whose RFC 8414 metadata lives on the gatekeeper origin).
- Registration: `POST <issuer>/oauth/register` (RFC 7591 dynamic client registration; Client ID
  Metadata Documents are also accepted). Public clients (`token_endpoint_auth_method: "none"`) get a
  `client_id` and use PKCE S256; confidential clients additionally get a secret. Clients without DCR
  can pre-register the same way and use the issued `client_id` in their OAuth settings.
- Authorization: `GET <issuer>/authorize` — behind the portal session. Browsers without one go
  through the portal sign-in and return to the consent page (client name, redirect host, granted
  scope upload/manage selectable, approve/deny). Approval redirects to the client's registered
  `redirect_uri` with a single-use code.
- Token: `POST <issuer>/oauth/token` (`authorization_code` + PKCE verifier, or `refresh_token`
  rotation: access tokens live **1 hour**, refresh tokens **1 year** and rotate on every use —
  presenting an already-rotated refresh token revokes the whole grant). `POST <issuer>/oauth/revoke`
  (RFC 7009) ends a token pair. Only SHA-256 hashes are stored.
- Management: the portal's dedicated **Authorized apps** page (`/apps`, separate from passkey
  management) lists every grant across apps (client, scope, authorized at, expiry) and revokes it
  (all its tokens die immediately). OAuth tokens are audience-bound to this `/mcp` resource and
  authenticate only there (manual `cgk_` keys, `ADMIN_TOKEN`, and browser sessions remain the
  `/api/admin/*` credentials) — under the same upload/manage scope gate at the tool layer; they can
  never purge, manage keys, or manage grants.

Client config — OAuth-capable clients need only the URL (discovery + registration + browser consent
happen automatically); add the header only when using a manual `cgk_…` key instead:

```sh
claude mcp add --transport http cat-gallery https://cat.ilovecode33.fyi/mcp \
  --header "Authorization: Bearer cgk_…"   # manual key; omit the header for the OAuth flow
```

```json
{
  "mcpServers": {
    "cat-gallery": {
      "url": "https://cat.ilovecode33.fyi/mcp",
      "headers": { "Authorization": "Bearer cgk_…" }
    }
  }
}
```

**Admission rules** — the single source of truth is `worker/mcpAdmission.ts` (shared by the endpoint
and the compressor below); both sides check before doing expensive work:

- Artifact (`upload_photo`): one WebP, decoded ≤ **2 MiB** (base64 length checked _before_
  decoding), width ≤ **2400px**, ≤ **8.64 MP** (2400×3600). No minimum size — small images upload
  exactly like large ones and are stored as thumb (≤640px) / wall (≤1280px) / full by width. No
  archived original travels this path (originals stay with the bulk script / web admin). The
  manifest reader already falls back to whichever single variant exists.
- Source (local, before compression): ≤ **32 MiB** (stat check, file not read yet), ≤ **64 MP**
  (metadata check, pixels not decoded yet) — local compression of bigger inputs risks multi-GB
  intermediate bitmaps on the client.

**Compression is a separate, client-side concern.** Any local compressor works if its output passes
admission. The reference compressor is `scripts/compress-upload.mjs` (sharp; orientation baked in,
EXIF/GPS stripped, never enlarges, quality steps down until ≤ 2 MiB):

```sh
bun scripts/compress-upload.mjs ~/Pictures/cat/longans-santa-hat.jpg --tags cat,santa
# → upload_photo arguments JSON on stdout; pass it to the MCP tool verbatim.
bun scripts/compress-upload.mjs ~/Pictures/cat --out-dir /tmp/cat-payloads --tags cat
# → one <name>.upload.json per photo (captions.json sidecar supported).
```

## CI test vs production deploy (this repo)

Deployment is split in two, mirroring the other apps:

- **CI test** — the `cat-gallery-worker` job in `.github/workflows/ci.yml` runs on every PR and push
  to `main` (when cat-gallery is affected): typecheck/build/test, `cf deploy --dry-run`, and
  `scripts/smoke-test.sh`, which boots both workers via `cf dev` and verifies the whole closed loop
  (401 without token, `--api` upload, D1 manifest, variant serving, temporary-key scoping, MCP
  `upload_photo` via the compressor CLI, the OAuth register→authorize→token→refresh flow, portal
  logout, trash/restore/purge) against local D1/R2. Nothing is deployed.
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
export ADMIN_TOKEN=...   # the server secret, or a temporary cgk_ upload-scoped key from /admin
bun scripts/upload-to-r2.mjs ~/Pictures/cat --api https://<your-worker>
bun scripts/upload-to-r2.mjs ~/Pictures/cat --dry-run --out /tmp/manifest.json
```

For agent-driven uploads, prefer the MCP flow in the previous section (compressor CLI +
`upload_photo` tool) — it leaves the master token with the owner and gives the agent a scoped,
expiring, revocable credential.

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
