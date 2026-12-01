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

Production deploys `apps/ui-landing/dist` to the `ilovecode33-ui` Pages project on the `main` branch
via [`.github/workflows/deploy-ui-landing.yml`](../../.github/workflows/deploy-ui-landing.yml). The
workflow also supports `workflow_dispatch` for manual deploys. This mirrors the OKR web and blog
production workflows.

The production hostname is `ui-landing.ilovecode33.fyi`. The custom domain is attached once to the
`ilovecode33-ui` Pages project (like `okr.ilovecode33.fyi` and `blog.ilovecode33.fyi`); the deploy
workflow does not create or attach domains. See the Cloudflare setup below.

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

## Cloudflare setup

The preview workflow creates the `ilovecode33-ui` Pages project on its first run. The custom domain
was attached once with this configuration:

- **Pages custom domain**: `ui-landing.ilovecode33.fyi` on the `ilovecode33-ui` project (active).
- **DNS**: a proxied CNAME `ui-landing.ilovecode33.fyi` → `ilovecode33-ui.pages.dev` in the
  `ilovecode33.fyi` zone, matching `okr.ilovecode33.fyi` and `blog.ilovecode33.fyi`.

If these ever need to be recreated, use the Cloudflare dashboard or API: add the custom domain under
**Workers & Pages → ilovecode33-ui → Custom domains**, then add the proxied CNAME record.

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
