# Deployment — @ilovecode33/ui-landing

The component gallery is a static site deployed to Cloudflare Pages. **Both PR previews and
production deployment are enabled.** Production deploys to the `ilovecode33-ui` project on the
`main` branch, reachable at `ui-landing.ilovecode33.fyi`. See the [app README](README.md) for an
overview.

## PR previews

[`.github/workflows/preview-ui-landing.yml`](../../.github/workflows/preview-ui-landing.yml) runs on
pull requests targeting `main`. It creates the `ilovecode33-ui` Pages project if it is absent,
builds `@ilovecode33/ui-landing`, deploys `apps/ui-landing/dist` under the branch `pr-<PR number>`,
runs a mobile Lighthouse audit against the preview URL, and posts/updates a PR comment showing the
project name (`@ilovecode33/ui-landing` / `ilovecode33-ui`), preview URL, and Lighthouse summary.

The workflow has a fork guard: pull requests from forks do not get previews, because they cannot
access the Cloudflare secrets.

## Production (enabled)

The intended production hostname is `ui-landing.ilovecode33.fyi`.

Production deployment is enabled via `.github/workflows/deploy-ui-landing.yml`:

- **push to `main`** automatically deploys `apps/ui-landing/dist` to the `ilovecode33-ui` Pages
  project.
- **workflow_dispatch** allows manually triggering a production deploy.
- On each successful deploy, an **idempotent step** attaches the custom domain
  `ui-landing.ilovecode33.fyi` to the Pages project (Cloudflare API).

After the first push to `main`, the custom domain becomes live. DNS propagation may take a few
minutes.

## Required GitHub secrets

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

These are the same secrets used by the blog workflows; no new secret is needed.

## Caching

[`public/_headers`](public/_headers) sets a one-year immutable cache for hashed `/static/*` assets.
HTML is intentionally left unmatched by those headers; the service worker
([`public/sw.js`](public/sw.js)) handles it with local-first stale-while-revalidate: navigations are
served from the cache immediately and the network copy replaces it in the background. Because of
this, a deploy may show the previous HTML on the next open; the following open picks up the new
markup. Hashed assets remain cache-first and immutable, so only the HTML incurs this one-open delay.

## Manual Cloudflare dashboard step (optional)

If the automatic API step cannot attach the domain (e.g. the workflow token lacks the `manage_pages`
scope), add the custom domain manually:

1. Go to **Pages → ilovecode33-ui → Custom domains**
2. Click **Add custom domain** and enter `ui-landing.ilovecode33.fyi`
3. Follow Cloudflare's instructions to add a CNAME record to your DNS provider if required.

## Local commands

From the repository root:

```bash
bun install
bunx turbo run dev --filter=@ilovecode33/ui-landing... # dev server on port 3200 (rsbuild.config.ts)
bunx turbo run build --filter=@ilovecode33/ui-landing  # static output in apps/ui-landing/dist
bunx turbo run typecheck build                         # full repo typecheck + build check
bun run test:e2e                                       # run Playwright E2E + visual screenshot diffs
bun run test:e2e:behavior                              # run behavioral E2E only (also runs in CI via e2e.yml)
bun run test:e2e:update                                # regenerate local visual screenshot baselines
```
