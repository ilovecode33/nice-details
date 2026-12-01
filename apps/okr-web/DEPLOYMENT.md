# Deployment — @ilovecode33/okr-web

The OKR tracker is a static site on Cloudflare Pages. Realtime sync uses a separate Cloudflare
Worker with a Durable Object room. See the [app README](README.md) for an overview.

## URLs

| Purpose                    | URL                                                    |
| -------------------------- | ------------------------------------------------------ |
| Production app             | `https://okr.ilovecode33.fyi`                          |
| Production realtime Worker | `https://sync.ilovecode33.fyi`                         |
| PR app preview             | `https://pr-<PR number>.ilovecode33-okr-web.pages.dev` |

## PR previews

[`.github/workflows/preview-okr-web.yml`](../../.github/workflows/preview-okr-web.yml) runs on pull
requests targeting `main`. It builds `@ilovecode33/okr-web`, deploys `apps/okr-web/dist` under
`pr-<PR number>`, runs a mobile Lighthouse audit against the preview URL, and posts/updates a PR
comment showing the project name (`@ilovecode33/okr-web` / `ilovecode33-okr-web`), preview URL, and
Lighthouse summary.

Preview deployments use the production realtime Worker through its workers.dev hostname
(`https://ilovecode33-okr-realtime.2y6ddt55g7.workers.dev`) so custom-domain DNS changes cannot
block a preview. Production uses `https://sync.ilovecode33.fyi`. Rooms are random and scoped to the
link, so a preview and production do not share state unless someone opens the same room link. No
per-PR Worker is deployed.

The workflow has a fork guard: pull requests from forks do not get previews, because they cannot
access the Cloudflare secrets.

## Production

[`.github/workflows/deploy-okr-web.yml`](../../.github/workflows/deploy-okr-web.yml) deploys `main`
to the Pages project with `--branch=main`. The `okr.ilovecode33.fyi` custom domain is attached to
the project.

Production deploys run immediately on every push to `main`. At build time, `bun.app.ts` resolves
`PUBLIC_APP_VERSION` via [`scripts/resolve-app-version.ts`](../../scripts/resolve-app-version.ts) (a
Changesets dry-run), so new content ships with its upcoming version right away while `release.yml`
commits the `package.json` and `CHANGELOG.md` bump asynchronously. Manual `workflow_dispatch` runs
are also supported, and runs never overlap (concurrency group `deploy-okr-web`).

The app detects updates by comparing the deployed `app-version` and `app-build` meta tags with the
values baked into the running bundle. Detection, the refresh navigation, and the service worker come
from [`@ilovecode33/app-updates`](../../packages/app-updates/README.md); `scripts/bun-build-app.ts`
copies its `sw.js` to `dist/sw.js`, and `main.tsx` calls `clearUpdateMarker()` plus
`registerServiceWorker()`.

Choosing **Update now** navigates to `/?__refresh=<timestamp>` instead of reloading the page: the
service worker answers that navigation with network markup and only rewrites its cached shell once
the response is ready, so the first click already shows the new version even while the old shell is
still cached. `main.tsx` then drops the marker with `history.replaceState`, keeping other query
parameters and the hash (a sync-room link) intact. The worker precaches its shell with
`cache: 'reload'` so the HTTP cache cannot seed a fresh cache with old markup, and it serves the
last good shell when an update navigation happens offline.

The worker only ever reads its own cache (`app-updates-shell-v1`). Reading through the global
`caches.match()` would walk every cache on the origin in creation order, so a shell left behind by
an older worker (the previous `okr-web-v2` / `okr-web-v3` names) would shadow the fresh copy and
keep installed apps stuck on an old build even after the worker updated itself.

## Bundle and cache

Eager code is split into content-hashed chunks so an update only downloads what changed. Hashed
assets are served `immutable` and cached by the worker, so an unchanged chunk costs nothing on the
next visit.

| Chunk            | gzip           | Changes when                                             |
| ---------------- | -------------- | -------------------------------------------------------- |
| `lib-react`      | ~69 kB         | React or React DOM is upgraded                           |
| `lib-zod`        | ~25 kB         | `zod` is upgraded                                        |
| `lib-ui` (+ CSS) | ~16 kB + ~6 kB | a component or style in `@ilovecode33/ui` changes        |
| `lib-domain`     | ~7 kB          | `okr-shared`, `persistence`, or `app-updates` changes    |
| `lib-icons`      | ~3 kB          | the app starts using a different Lucide icon             |
| `index` (+ CSS)  | ~23 kB + ~3 kB | app code or short localized copy changes                 |
| `document-*`     | ~0.7–2.2 kB    | the opened document changes; one lazy chunk per language |

The long-form documents (privacy policy, help, open-source thanks) are not part of the app copy:
`src/documents/<locale>/<document>.ts` is imported on demand by `useDocument`, so opening a Settings
page downloads one ~1–2 kB gz chunk, and idle-time prefetching warms the active language for offline
use.

Before splitting, everything except React and zod sat in `index` (~52 kB gz), so every release
re-downloaded that plus occasionally `lib-react` (~69 kB) when Rspack's short deterministic module
ids collided. Today a copy-only or app-only release downloads `index` (~23 kB) plus the ~1.7 kB HTML
— about half of the old payload — and the vendor chunks stay in the cache across releases (verified
by building consecutive releases and comparing hashes; an occasional id collision can still re-hash
one vendor chunk).

## Realtime Worker

- Worker: `ilovecode33-okr-realtime`
- Source: `apps/okr-realtime`
- Production domain: `sync.ilovecode33.fyi` (Workers custom domain)
- Deploy:
  [`.github/workflows/deploy-okr-realtime.yml`](../../.github/workflows/deploy-okr-realtime.yml) on
  pushes to `main`

The Worker has a `SyncRoom` Durable Object. Each room stores the latest encrypted OKR payload and
broadcasts changes over WebSocket. It keeps ciphertext and revision metadata for up to 24 hours
after the last device leaves; the AES-GCM key stays in the URL fragment and never reaches the
Worker. The origin allowlist accepts `https://okr.ilovecode33.fyi`, Pages preview/production
domains, and `localhost`.

The room record is versioned independently (`ROOM_RECORD_VERSION` in
`apps/okr-realtime/src/room.ts`). Records written before versioning are read as version 1. Because
the payload is opaque ciphertext, changing the OKR document shape requires only a client migration —
the Worker never rewrites stored documents. Changes to the record envelope itself need a reader that
accepts the previous shape.

## Data migrations

Persisted shapes (IndexedDB document, saved sync room, room record) follow
[`02-data-migrations.md`](../../packages/ai-rules/03-architecture/02-data-migrations.md). Before
releasing a change that alters a stored shape: bump the matching version constant, register the
migration, keep old records readable, refuse newer records, and add tests for old, corrupt, and
newer data.

## Required GitHub secrets

- `CLOUDFLARE_API_TOKEN` — Pages deployments
- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_WORKERS_API_TOKEN` — realtime Worker deploys; requires Workers Scripts:Edit and
  Durable Objects:Edit

Without the Workers token, the realtime Worker deploy is skipped; the Pages app still deploys.

## Cloudflare resources

- Pages project: `ilovecode33-okr-web`
- DNS: `okr.ilovecode33.fyi` CNAME → `ilovecode33-okr-web.pages.dev` (proxied)
- Worker: `ilovecode33-okr-realtime`
- Worker custom domain: `sync.ilovecode33.fyi`

No GitHub-to-Cloudflare Git integration is required. Deployments are Direct Upload through
`wrangler` and the API token.

## Local commands

From the repository root:

```bash
bun install
bunx turbo run dev --filter=@ilovecode33/okr-web... # dev server on port 3201
bunx turbo run build --filter=@ilovecode33/okr-web  # static output in apps/okr-web/dist
bunx turbo run typecheck build test                 # full repo check
```

To inspect the production bundle locally:

```bash
bunx turbo run build --filter=@ilovecode33/okr-web
python3 -m http.server 3211 --directory apps/okr-web/dist
# open http://localhost:3211
```
