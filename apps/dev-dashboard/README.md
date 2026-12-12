# Dev Dashboard

One page that answers "what is running where" for this repository: production environments, live
per-branch previews (Cloudflare Workers and Pages), open pull requests with check status, open
GitHub issues (the repo's requirements/todo work queue), a Cloudflare resource inventory (Workers /
D1 / R2 / Pages), and derived insights. It exists because preview environments were previously
discoverable only by digging through per-PR bot comments.

Production: <https://dev-dashboard.ilovecode33.fyi> — each PR also gets a per-branch preview worker
(`dev-dashboard-<slug>.workers.dev`) from `preview-dev-dashboard.yml`, with a Lighthouse summary
(mock-content labeling does not apply here; the dashboard renders live data).

## Data sources (server-side only)

| Section             | Source                                                                               |
| ------------------- | ------------------------------------------------------------------------------------ |
| Open PRs + checks   | GitHub API (`pulls`, per-head `check-runs`; optional `GH_TOKEN`, ETag-conditional)   |
| Open issues         | GitHub API (`issues?state=open`, PR-shaped entries excluded; same token/ETag path)   |
| Worker previews     | Cloudflare API `workers/scripts` + `workers/subdomain`                               |
| D1 / R2 inventory   | Cloudflare API `d1/database`, `r2/buckets`                                           |
| Pages previews      | Cloudflare API `pages/projects` + latest preview deployment per project              |
| Production registry | `worker/registry.ts` (static map of apps to workflows; URLs derived live, see below) |
| Insights            | Computed server-side by joining the above — quota pressure, orphaned previews, PRs   |
|                     | without previews, failing checks. Deliberately **not** links to repo docs: the repo  |
|                     | already has those; the dashboard only adds knowledge derived from live state.        |

Responses are cached for 5 minutes in the Worker isolate, and GitHub calls revalidate with ETags
(304s do not consume the unauthenticated rate limit — important because Worker egress IPs are shared
and exhaust it fast, surfacing as 403s). Every source degrades independently: a failed section
renders its error once (GitHub errors are not duplicated into the Cloudflare section) and the rest
of the dashboard still works. When no Cloudflare token is configured, the Cloudflare section reports
that explicitly and GitHub/registry sections still render.

Production URLs are derived live, not hand-listed: registry `prodUrl` override wins (deep links like
cat-gallery's `/show`), then the Worker's custom domain, then the Pages canonical/custom domain,
then the platform subdomain (`workers.dev` / `pages.dev`).

Resources are grouped by PR/branch: Workers, D1 databases, R2 buckets, and Pages deployments sharing
a branch slug render under one group labeled by their matching open PR when one exists, plus
Production and Shared preview groups.

## AI / machine-readable access

The dashboard is public and read-only, and is designed to be consumed by agents and tools without
executing the SPA. Discovery starts at [`/llms.txt`](https://dev-dashboard.ilovecode33.fyi/llms.txt)
(an [llmstxt.org](https://llmstxt.org) index) and
[`/api/openapi.json`](https://dev-dashboard.ilovecode33.fyi/api/openapi.json) (the OpenAPI 3.1
contract); `robots.txt` allows all crawlers, and every API response carries CORS
(`Access-Control-Allow-Origin: *`), an `ETag` (conditional GET -> `304`), and `Link` headers to the
OpenAPI/llms.txt alternates.

| Endpoint                             | Returns                                                                       |
| ------------------------------------ | ----------------------------------------------------------------------------- |
| `/api/summary`                       | Canonical payload (`apiVersion: 1`): production, branch groups, PRs, insights |
| `/api/summary?format=md` (or `txt`)  | The same summary as Markdown (or plain text)                                  |
| `/api/pull-requests?checks=failing`  | Open PRs only; filters `checks=`, `q=`                                        |
| `/api/issues?label=type:chore`       | Open issues only (work queue); filters `label=`, `author=`, `q=`              |
| `/api/production?app=<appId>`        | Production environments only                                                  |
| `/api/insights`                      | Derived insights only (stable `id` codes, e.g. `d1-quota-pressure`)           |
| `/api/groups` · `/api/groups/<slug>` | Branch groups; one group by slug (404 lists `availableSlugs`)                 |
| `/api/health` · `/healthz`           | Liveness without upstream calls                                               |

Content negotiation works on `/api/summary` and on `/` itself (`Accept: text/markdown` or
`application/json` returns data instead of the SPA shell; browsers still get HTML). Query filters on
`/api/summary`: `?sections=production,pullRequests,issues`, `?pr=<number>` (that PR + its group),
`?checks=`, `?app=`, `?slug=`, `?label=`/`?author=` (issues), `?q=<text>`; invalid values return a
`400` JSON error envelope naming the valid values. Unknown API paths return a structured `404`
listing the endpoints; writes return `405`.

Examples:

```bash
curl -H "Accept: text/markdown" https://dev-dashboard.ilovecode33.fyi/api/summary
curl "https://dev-dashboard.ilovecode33.fyi/api/pull-requests?checks=failing"
curl "https://dev-dashboard.ilovecode33.fyi/api/groups/feat-ui-link-and-favicons"
```

Branch groups carry machine-readable lifecycle metadata beside the UI's **Permanent** tag:
`kind: "production" | "shared-preview"` groups are `permanent: true` — they exist independently of
any PR and are never preview-cleanup targets — while `kind: "branch"` groups are ephemeral per-PR
previews (an unmatched branch group is an orphaned preview candidate). Section failures degrade
independently (`githubError`, `issuesError`, `cloudflare.errors[]`) so partial payloads stay usable;
check `generatedAt` for freshness (rebuilt at most every 5 minutes; `?fresh=1` forces a rebuild).
Issue-queue hygiene is derived server-side as insights: `untriaged-issues` (no labels) and
`stale-issues` (not updated in 30+ days) — see the issues workflow in
[`09-issues-workflow.md`](../../packages/ai-rules/04-workflow/09-issues-workflow.md).

## Secrets

The Worker reads runtime secrets injected at deploy time (`CF_API_TOKEN`, `CF_ACCOUNT_ID`, via
`--secrets-file` in `deploy-dev-dashboard.yml`): a Cloudflare API token scoped to **read** access
(Workers Scripts, D1, R2, Pages) for this account. The tokens never reach the browser; the page
exposes resource names and preview URLs only — no data, credentials, or response bodies from those
APIs.

Two more optional secrets, same injection path:

- `GH_TOKEN` (from repo secret `GH_DASHBOARD_TOKEN`): a fine-grained PAT with read-only
  Metadata/Pull requests/Issues on this repo (fine-grained PATs have no `Checks` permission — that
  exists only for GitHub Apps — so the check-runs call retries unauthenticated, which works for this
  public repo). Without it, GitHub calls are unauthenticated and can hit the shared-egress rate
  limit (403); ETag caching keeps usage low but a token is the reliable config.
- `POSTHOG_KEY`/`POSTHOG_HOST` (from the `PUBLIC_POSTHOG_*` repo vars): server-side error forwarding
  via `createServerLogger`, plus the browser app's own telemetry (`src/telemetry.ts`, same wiring as
  cat-gallery). Both client and Worker log through `@ilovecode33/logger` + `@ilovecode33/telemetry`
  per the toolchain rule (§7 Logging and telemetry).

## Development

```bash
bunx turbo run dev --filter=@ilovecode33/dev-dashboard...  # local cf dev
bunx turbo run build test typecheck --filter=@ilovecode33/dev-dashboard...
```

The frontend is a Vite + React app on `@ilovecode33/ui` (`UIFoundation` tokens/global styles,
`Badge`/`Button` components, token-based CSS Modules) served as Worker static assets; the Worker
entry (`worker/index.ts`) handles `/api/*` first. API data renders through React text bindings (no
`dangerouslySetInnerHTML`).

## Adding an app to the registry

1. Add the app to `REGISTERED_APPS` in `worker/registry.ts` (worker base name or Pages project), so
   its previews classify instead of landing in "other workers".
2. If the app is browser-facing, its preview/deploy workflows must run the shared Lighthouse action
   (see
   [06-infrastructure-toolchain](../../packages/ai-rules/04-workflow/06-infrastructure-toolchain.md));
   `bun run check:rules` enforces coverage.
3. If the app is deployable, it must also join the logging/telemetry must lists in the same PR
   (toolchain §7; `bun run check:rules` enforces `logging-telemetry-coverage`).
