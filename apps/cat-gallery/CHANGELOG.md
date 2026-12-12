# @ilovecode33/cat-gallery

## 0.1.11

### Patch Changes

- 7ea39c7: Remove original-file uploads from cat-gallery: the admin page and the bulk script now
  upload only the encoded WebP variants + metadata, the `POST /api/admin/photos/:id/original` attach
  endpoint and the private `cat-gallery-originals` R2 bucket binding are gone (the bucket is no
  longer provisioned by deploy/preview workflows), and purge no longer deletes an archived original.
  The locally computed source-hash identity/dedupe is unchanged; the dormant `original_key` D1
  column is left in place for existing databases.

## 0.1.10

### Patch Changes

- 76ace31: Cat admin photo/trash lists now use stale-while-revalidate: a per-tab cache renders
  instantly on revisit while the list revalidates in the background (no clearing, no empty-state
  flash on tab switches or reloads), first visits show skeleton cards, and thumbnails show a
  Skeleton placeholder that fades in on load (photos without a thumb variant show a placeholder
  graphic instead of a blank box; motion respects `prefers-reduced-motion`).

  The gatekeeper portal's OAuth grant management moves to its own **Authorized apps** page at
  `/apps` (separate from passkey management on `/manage`, with nav between the two and Sign out on
  both), so MCP authorization management stands alone from passkey administration.

- d76ceb2: Add temporary API keys, an OAuth authorization server, and a remote MCP endpoint for
  agent-driven photo management.

  Cat-gallery: `/admin` can mint scoped, expiring `cgk_` keys (upload / manage, up to 1 year; only
  SHA-256 hashes stored) and revoke them; ephemeral keys can never purge photos or manage other
  keys. `POST /mcp` is a stateless Streamable-HTTP MCP endpoint served with the official SDK
  transport (`agents` `createMcpHandler` + `@modelcontextprotocol/server`) exposing `upload_photo`,
  `list_photos`, `update_photo`, `trash_photo`, `restore_photo`, and settings tools over the
  existing admin catalog — no purge tool by design. `upload_photo` takes one client-compressed WebP
  artifact under shared admission rules (≤ 2 MiB decoded, width ≤ 2400px, ≤ 8.64 MP; no minimum
  size), and a standalone compressor CLI (`scripts/compress-upload.mjs`) produces admission-passing
  payloads locally with source admission (≤ 32 MiB / ≤ 64 MP checked before decode). Manual `cgk_`
  keys, the primary `ADMIN_TOKEN`, and browser sessions keep working on `/mcp` exactly as before.

  Auth-gatekeeper: the portal Worker is now also the OAuth 2.0 authorization server for MCP resource
  servers (`@cloudflare/workers-oauth-provider` split role): RFC 8414/9728 discovery, RFC 7591
  dynamic client registration (plus Client ID Metadata Documents), a passkey-session-backed consent
  page at `/authorize`, authorization-code + PKCE, rotating refresh tokens (1-hour access, 1-year
  refresh, reuse detection), and RFC 7009 revocation, with state in KV and token validation exposed
  to resource servers over the existing service binding (`validateToken` RPC). MCP clients therefore
  authorize in-browser and save tokens automatically instead of copying keys. The portal gains an
  active Sign out button (wired to its existing `POST /api/auth/logout`) and an **Authorized apps**
  management section listing and revoking OAuth grants.

- 333bf28: Move MCP API-key management on its own view (`/admin/mcp`, switched in place via a
  Segmented control with no page navigation) instead of a card among photo management, and stop the
  photo/trash lists from reloading on every tab switch: the per-tab SWR cache now has a 30-second
  freshness window (revisits within it make no request) and visited tabs stay mounted keep-alive
  style, so images are never re-fetched on switch. The gatekeeper portal's Passkeys / Authorized
  apps switcher likewise becomes an in-page Segmented control (URL kept in sync via `replaceState`)
  instead of link navigation.

## 0.1.9

### Patch Changes

- aa98cc7: Desktop browse hero no longer crops the featured photo: the two-column banner now sizes
  the photo pane by the photo's own aspect ratio at a fixed 420px height (`object-fit: contain`), so
  portrait photos show whole beside the info panel instead of being cover-cropped or letterboxed
  into dead side space.

## 0.1.8

### Patch Changes

- 44f5615: Redesign the browse hero on desktop as a two-column banner: the featured photo fills the
  left pane edge-to-edge (cover, subject-biased crop) beside a padded info panel, instead of a
  full-width box that letterboxed portrait photos into a narrow central column with dead space on
  both sides. The stacked mobile layout is unchanged.
- 438879e: Move the /show fullscreen prompt from a centered full-screen scrim (which dimmed and
  blurred the photo wall behind it) to a small bottom-right pill above the version badge, with no
  backdrop blur — the wall stays sharp and unobscured from first paint, giving a fuller fullscreen
  viewing experience. Clicks pass through the pill to the page-level fullscreen handler; only the
  browse link captures them.

## 0.1.7

### Patch Changes

- 660b00a: Browse page now opens with Longan front and center: a featured hero photo (eager, largest
  variant) with her name/birthday/spayed badges, a back-to-the-wall button, and a centered lightbox
  stage that keeps the photo centered at any size with real browser-fullscreen toggle — all built on
  `@ilovecode33/ui` Button/Badge/ActivityIndicator. The site favicon is now Longan's photo,
  optimized to ico + 192px WebP + 180px apple-touch-icon derivatives.

## 0.1.6

### Patch Changes

- aef6e1b: Add the design-system `Link` component: theme-accent styling from tokens, 2px accent
  focus ring, optional leading icon, and `external` mode (new tab + `rel="noopener noreferrer"` +
  suffix arrow icon + screen-reader suffix). Wired into the landing component gallery (Navigation
  group, live example) and migrated every raw `<a>` in UI-based apps to it (auth-gatekeeper,
  cat-gallery, dev-dashboard, image-gallery). Every web app that lacked one now ships
  `favicon.svg` + `favicon.ico` in `public/`, linked from `index.html` (blog, cat-gallery,
  dev-dashboard, editor, image-gallery, ui-landing). The frontend conventions now require both,
  enforced by `check:rules` (`raw-anchor`, `favicon-missing` in the workspace-conventions
  checkpoint).
- Updated dependencies [aef6e1b]
  - @ilovecode33/ui@0.17.0
  - @ilovecode33/ui-types@0.17.0

## 0.1.5

### Patch Changes

- ad9a663: Add a non-fullscreen browse view at `/browse` for watching on phones and desktop
  browsers: a responsive thumbnail grid (2 columns on phones, auto-fill wider columns from 768px,
  thumb variants with lazy loading and aspect-ratio boxes to avoid layout shift) and a large-photo
  lightbox with touch swipe, keyboard arrows/Esc, prev/next buttons (44px touch targets), and
  safe-area padding. The `/show` fullscreen prompt now links here as the non-fullscreen alternative;
  the wall itself is unchanged. Localized in en/zh-TW/de.
- 57cfa85: Fix the frontend telemetry pipeline silently shipping without its PostHog key: map the
  `PUBLIC_*` env vars the app reads (`PUBLIC_APP_ENV`, `PUBLIC_PR_NUMBER`, `PUBLIC_POSTHOG_KEY`,
  `PUBLIC_POSTHOG_HOST`) in `vite.config.ts` `define`, matching ui-landing/okr-web. Vite does not
  expose `PUBLIC_*` vars via `import.meta.env` by default, so the deployed bundle previously baked
  them as undefined and the PostHog transport no-opped despite the vars being set in CI. Also adds a
  `vite-public-env-define` check to `check:rules` so any app reading an unmapped `PUBLIC_*` var
  fails.
- 7d3690d: Seed a mock gallery (3 photos) into the cat preview environment before the Lighthouse
  audit runs, so preview scores measure the real `/show` rendering path instead of an empty gallery
  shell (which inflated Performance to 99). The seed writes the same WebP variant objects and
  catalog rows the admin upload path produces (`apps/cat-gallery/scripts/seed-lighthouse-mock.mjs`,
  idempotent per preview slug, non-blocking on failure), and the preview comment labels the scores
  as a mock-gallery synthetic baseline only when seeding succeeded. The toolchain rule now requires
  representative content for preview audits, enforced by a `lighthouse-mock-seed` check in
  `check:rules`.
- 7927d8a: Run Lighthouse for cat-gallery: the shared lighthouse action now audits the preview
  deployment (`/show`) on every affected PR and the production deployment on deploy, with the score
  summary posted to the PR preview comment — matching blog, ui-landing, and okr-web. The toolchain
  rule now requires Lighthouse coverage for every browser-facing frontend app, enforced by a
  `lighthouse-coverage` check in `check:rules`.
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
- Updated dependencies [ed43455]
  - @ilovecode33/image-gallery-r2@0.1.4
  - @ilovecode33/photo-wall@0.3.7

## 0.1.4

### Patch Changes

- 47a6384: Stop strongly caching the gallery manifest and revalidate it live instead. The manifest
  endpoint now serves `Cache-Control: public, max-age=0, must-revalidate` with a content-hash ETag
  (excluding `generatedAt`), answering conditional requests with a bodyless 304 — the previous
  `max-age=60, stale-while-revalidate=86400` let browsers serve a stale disk-cached manifest. The
  `/show` gallery context now revalidates every 15s via a new `forceRefresh` option on the r2
  source's `fetchConfig`/`fetchPlaylist`, applying uploads, purges, and settings changes without a
  manual reload and skipping state updates when nothing changed.
- Updated dependencies [47a6384]
  - @ilovecode33/image-gallery-r2@0.1.3

## 0.1.3

### Patch Changes

- fa65789: Add a unified passkey auth gatekeeper: a new `@ilovecode33/auth-passkey` library
  (WebAuthn ceremonies over `@simplewebauthn/server` with a D1 credential/challenge store), a new
  `apps/auth-gatekeeper` portal Worker that owns passkey registration and login and hands apps a
  one-time code (per-environment app registry injected at deploy time), and cat-gallery integration
  — `/auth/callback` exchanges portal codes for HttpOnly session cookies, the admin gate links to
  the portal passkey sign-in, and the ADMIN_TOKEN becomes a script/recovery path exchanged for a
  cookie instead of being kept in browser storage. The bulk script and Bearer API auth are
  unchanged.
- 200369c: Move playback-speed control from the display page to the admin console, as a server-side
  gallery setting: the admin settings form now has a speed slider (0.25×–3×) saved through
  `PUT /api/admin/settings`, stored in D1, delivered to `/show` via the manifest (`speed` field,
  clamped on read/write), and applied by the gallery context to the Presentation/photo-wall pan.
  This makes the setting work across devices (admin on a phone/computer, display on a TV) instead of
  only within one browser's localStorage. The `/show` slider and local speed storage are removed.
  Manifest/config `speed` is optional in `@ilovecode33/image-gallery-r2` for older manifests.
- 4c6a8a5: Show the app's own build version (`__APP_VERSION__`, resolved at build time) in the
  bottom-right badge instead of the image-gallery-r2 SDK version. The badge is a deployment sanity
  marker for the gallery app itself, so it now names the app build that is live.
- d580f37: Ship the turbo-built bundle instead of letting `cf deploy` rebuild it. Plain `cf deploy`
  re-runs the Vite build at deploy time, discarding the turbo build step's output — and because the
  deploy steps carried no build-time env, the shipped cat-gallery bundle was rebuilt without
  `VITE_GALLERY_MANIFEST_URL`, which dead-code-eliminated the manifest source to a constant throw
  and left `/show` permanently empty while `/admin` showed the same photos. App build scripts now
  take `CF_BUILD_MODE` (default `production`; preview workflows build with `preview` +
  `PREVIEW_SLUG`, declared in each app's `turbo.json` build `env` for correct caching), and every
  Vite `cf deploy` step uses `--prebuilt` so exactly the turbo-built Build Output ships. The
  deploy-step env parity from the earlier fix is kept as a fallback if a rebuild ever happens.
- 2204917: Make web-admin uploads return immediately instead of waiting on the whole pipeline per
  file: picked files appear instantly as queue placeholders, WebP variants encode in parallel, and
  the variants upload first through a new concurrency-limited request pool (decoding stays
  serialized to bound memory) so the photo goes live in the gallery as soon as they land. The
  original file is then attached in the background via the new `POST /api/admin/photos/:id/original`
  endpoint (the bulk `--api` script's single-request flow is unchanged), and the Worker now stores
  variants in parallel after validating them all up front.
- 70b46bb: Encode WebP variants with a shipped WASM libwebp codec (`@jsquash/webp`, added for this)
  running in a dedicated worker, with main-thread WASM and native-canvas fallbacks. Safari's canvas
  has no WebP encoder (it silently falls back to PNG, which the admin page previously rejected), so
  web uploads now work in Safari too — including its native HEIC decoding — instead of requiring
  Chrome/Firefox or the bulk script. Resizing also switches to stepwise downscale (2400 → 1280 → 640
  from the previous canvas) so the full-resolution bitmap is sampled once instead of three times.
  Decoding stays native (hardware-accelerated; HEIC only exists there).
- 64b611e: Fix the photo wall ignoring newly uploaded photos. The wall strip was persisted to
  sessionStorage and restored unconditionally, so a strip built when the gallery had fewer photos
  (e.g. a single photo repeated across every tile) shadowed the current manifest for the whole
  session — uploads never appeared and purged photos kept rendering as broken frames. Restored
  strips are now validated against the current gallery's photo ids, and the strip rebuilds whenever
  the gallery set changes (uploads/purges); an empty manifest (still loading/failed) keeps the last
  good strip.
- 705a33f: Expose `./package.json` from `@ilovecode33/image-gallery-r2` and show the SDK's version
  in cat-gallery's version badge: the discreet bottom-right marker on the display now reads the SDK
  version from the SDK's own `package.json` (single source of truth, updated by Changesets releases)
  instead of the app's build version, so it always names the gallery-viewing SDK build that is live.
- Updated dependencies [fa65789]
- Updated dependencies [200369c]
- Updated dependencies [705a33f]
  - @ilovecode33/auth-passkey@0.1.1
  - @ilovecode33/image-gallery-r2@0.1.2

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
