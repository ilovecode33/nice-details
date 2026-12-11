# Deployment workflows

Scope: every production deploy workflow in `.github/workflows/` (currently `deploy-okr-web`,
`deploy-blog`, `deploy-blog-api`, `deploy-okr-realtime`, and `deploy-cat-gallery`) and the release
workflow. `cat-gallery` additionally has a dedicated `cat-gallery-worker` CI job (cf dry-run + local
closed-loop smoke test) in `ci.yml`; its production workflow deploys the Worker before applying D1
migrations, so the first deploy provisions the database declared without an ID.

## Why

Waiting for `release.yml` to open, validate, and merge a `chore: version packages` PR before
deploying adds a second full CI cycle to every release. Instead, web apps compute their upcoming
Changesets version at build time via a non-mutating dry-run (`changeset status --output`), so
content and its final version number deploy together immediately on merge to `main`.

## Rules

- **Web app builds resolve their upcoming release version via dry-run.**
  [`scripts/resolve-app-version.mjs`](../../../scripts/resolve-app-version.mjs) reads
  `PUBLIC_APP_VERSION` if set, otherwise computes `newVersion` from pending `.changeset/*.md` files
  via `changeset status --output` (falling back to `package.json` when no changeset applies). Each
  app that embeds it declares `$TURBO_ROOT$/.changeset/*.md` and `PUBLIC_APP_VERSION` in its own
  package `turbo.json` so cached app builds stay accurate without invalidating upstream libraries.
- **Production deploy workflows run immediately on `push` to `main`.** They do not wait for or get
  dispatched by `release.yml`. Because `release.yml` merges `chore: version packages` using
  `GITHUB_TOKEN`, that version commit does not trigger a duplicate deploy.
- Every deploy workflow declares its own `concurrency` group (`deploy-<name>`) with
  `cancel-in-progress: false`, so an older run can never finish after a newer one and overwrite it.
- Pull request preview workflows use [`lighthouse`](../../../.github/actions/lighthouse/action.yml)
  and [`preview-comment`](../../../.github/actions/preview-comment/action.yml) so each PR comment
  names both the workspace package and Cloudflare Pages project alongside mobile Lighthouse scores,
  and production static deploys run the same Lighthouse audit.
- Every deploy workflow keeps `workflow_dispatch` so an operator can deploy by hand at any time.
- **Worker deploys run on `cf`, Pages deploys keep `wrangler-action`.** Worker workflows
  (`deploy-blog-api`, `deploy-okr-realtime`, `deploy-cat-gallery`, `deploy-auth-gatekeeper`, and the
  cat/gatekeeper preview) deploy with `bunx cf deploy` from each app's `cloudflare.config.ts`
  (wrangler remains only as cf's internal bundler dependency); D1 migrations use
  `cf d1 migrations apply <database-id> --dir migrations` and secret syncs use
  `cf workers secrets update --type secret_text`. Pages workflows are the one documented exception:
  `cf pages deploy` has no project/branch directory-deploy equivalent (only the low-level manifest
  protocol), so `cloudflare/wrangler-action` still performs Pages direct uploads until cf ships one.
- **Ship the turbo-built output with `cf deploy --prebuilt`; never let the deploy step rebuild with
  different env.** Plain `cf deploy` on a Vite app re-runs the Vite build ("Delegating to vite
  build") and ships that bundle — the turbo build step's output is discarded — so build-time
  variables (`VITE_*`, plus any `PUBLIC_*` the Vite build reads, including per-environment pairings
  such as `VITE_AUTH_PORTAL_URL`) set only on the build step never reach production. Missing
  variables fail silently: Vite inlines `undefined` and dead-code elimination can collapse the
  affected source into a constant throw (cat-gallery's manifest source became "not configured",
  leaving `/show` permanently empty while `/admin` worked), even though `turbo run build` looks
  healthy. Therefore: build with the exact mode/env being deployed (app build scripts take
  `CF_BUILD_MODE`, default `production`; preview workflows set `CF_BUILD_MODE=preview` and
  `PREVIEW_SLUG`), declare every such variable in the app package's `turbo.json` build `env` so
  turbo hashing distinguishes modes and cache hits cannot resurrect a wrong-mode artifact, and
  deploy with `bunx cf deploy --prebuilt` so exactly the turbo-built Build Output ships. If a deploy
  step ever rebuilds (no `--prebuilt`), repeat the build-time env verbatim there too. Pages
  workflows are unaffected (they upload the prebuilt `dist/`). After changing deploy env, verify the
  deployed bundle contains the inlined literals and render-check the affected route.
- **One Cloudflare API token for every deploy.** All workflows (Pages deploys and previews, Workers,
  and cat-gallery) share the single `CLOUDFLARE_API_TOKEN` secret plus `CLOUDFLARE_ACCOUNT_ID` and
  the identical `TURBO_*` remote-cache env block — do not introduce a second token name. The token
  carries the union of scopes the targets need (Pages:Edit, Workers Scripts:Edit, and per-app extras
  such as Durable Objects:Edit for `okr-realtime`, D1:Edit and Workers R2 Storage:Edit for
  `cat-gallery`). Worker deploys stay guarded by `if: env.CLOUDFLARE_API_TOKEN != ''` so a missing
  token skips the deploy instead of failing it. App-specific secrets (for example cat-gallery's
  `CAT_GALLERY_ADMIN_TOKEN`, synced to the Worker's `ADMIN_TOKEN`) stay per-app and are documented
  in the app's README.

## Preview branch (integration & regression)

The long-lived `preview` branch is the pre-release integration environment: feature branches merge
into it (individually or several at once) to run multi-branch regression before anything reaches
`main`. Rules:

- CI (`verify`, `Cat gallery Worker test`, e2e) runs on pushes to and PRs targeting `preview`;
  branch protection requires those checks, forbids force-push/deletion, and allows admin bypass only
  for the owner's integration merges.
- Pushes to `preview` redeploy the isolated `*-preview` cat/auth environments (their own D1/R2 —
  never production data), so the merged preview tip is always the testable pre-release package.
- Per-branch preview isolation: PR/feature-branch previews use slug-suffixed workers
  (`cat-gallery-<slug>`, `auth-gatekeeper-<slug>`, `ilovecode33-blog-api-<slug>`,
  `ilovecode33-okr-realtime-<slug>`) with their own D1 databases and R2 buckets, so concurrent
  branch testing cannot interfere. `cleanup-preview.yml` deletes all associated resources (workers
  first, then D1 databases resolved by name, then R2 buckets) when a PR closes or its branch is
  deleted; the shared `preview` slug environment is never cleaned up. Pages PR previews are isolated
  per PR by the platform (`pr-<number>` deployments). (GitHub runs `delete`-event workflows from the
  default branch, so the branch-deletion trigger only takes effect once `cleanup-preview.yml` is on
  `main`; the PR-closed trigger works from the head branch immediately, and any slug can also be
  cleaned up manually via `workflow_dispatch`.)
- Promotion is a PR from `preview` to `main` with green checks; immediately after promotion, reset
  `preview` to the new `main` (`git branch -f preview origin/main` from a clean tree, then
  force-push — the one sanctioned force-push, since preview is a published integration tip, not
  history anyone builds on).

## Checklist for a new deploy workflow

```md
- [ ] Web apps embedding `PUBLIC_APP_VERSION` use `scripts/resolve-app-version.mjs` in
      `vite.config.ts` and declare `.changeset/*.md` in their own `turbo.json`
- [ ] Has `workflow_dispatch` and its own non-cancelling `concurrency` group
- [ ] Uses the single `CLOUDFLARE_API_TOKEN` secret plus the shared `CLOUDFLARE_ACCOUNT_ID` /
      `TURBO_*` env
- [ ] Documented in the app's `DEPLOYMENT.md` and in `RELEASING.md` if the rule changes
```
