# Dev Dashboard

One page that answers "what is running where" for this repository: production environments, live
per-branch previews (Cloudflare Workers and Pages), open pull requests with check status, a
Cloudflare resource inventory (Workers / D1 / R2 / Pages), and links into the repo knowledge base.
It exists because preview environments were previously discoverable only by digging through per-PR
bot comments.

Production: <https://dev-dashboard.ilovecode33.fyi> — each PR also gets a per-branch preview worker
(`dev-dashboard-<slug>.workers.dev`) from `preview-dev-dashboard.yml`, with a Lighthouse summary
(mock-content labeling does not apply here; the dashboard renders live data).

## Data sources (server-side only)

| Section             | Source                                                                  |
| ------------------- | ----------------------------------------------------------------------- |
| Open PRs + checks   | GitHub public API (`pulls`, per-head `check-runs`)                      |
| Worker previews     | Cloudflare API `workers/scripts` + `workers/subdomain`                  |
| D1 / R2 inventory   | Cloudflare API `d1/database`, `r2/buckets`                              |
| Pages previews      | Cloudflare API `pages/projects` + latest preview deployment per project |
| Production registry | `src/registry.ts` (static map of apps to URLs and workflows)            |
| Knowledge links     | `src/registry.ts` (links only — docs stay the source of truth in-repo)  |

Responses are cached for 2 minutes in the Worker isolate. Every source degrades independently: a
failed section renders its error and the rest of the dashboard still works. When no Cloudflare token
is configured, the Cloudflare section reports that explicitly and GitHub/registry sections still
render.

## Secrets

The Worker reads two runtime secrets injected at deploy time (`CF_API_TOKEN`, `CF_ACCOUNT_ID`, via
`--secrets-file` in `deploy-dev-dashboard.yml`): a Cloudflare API token scoped to **read** access
(Workers Scripts, D1, R2, Pages) for this account. The token never reaches the browser; the page
exposes resource names and preview URLs only — no data, credentials, or response bodies from those
APIs.

## Development

```bash
bunx turbo run dev --filter=@ilovecode33/dev-dashboard...  # local cf dev
bunx turbo run build test typecheck --filter=@ilovecode33/dev-dashboard...
```

The frontend is a single self-contained HTML document with vanilla JS (no framework, no external
assets): knowledge must stay visible even when other services are down, and there is nothing to
hydrate. API responses are rendered exclusively via `textContent`/DOM construction.

## Adding an app to the registry

1. Add the app to `REGISTERED_APPS` in `src/registry.ts` (worker base name or Pages project), so its
   previews classify instead of landing in "other workers".
2. If the app is browser-facing, its preview/deploy workflows must run the shared Lighthouse action
   (see
   [06-infrastructure-toolchain](../packages/ai-rules/04-workflow/06-infrastructure-toolchain.md));
   `bun run check:rules` enforces coverage.
