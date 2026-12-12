# Dev Dashboard

One page that answers "what is running where" for this repository: production environments, live
per-branch previews (Cloudflare Workers and Pages), open pull requests with check status, a
Cloudflare resource inventory (Workers / D1 / R2 / Pages), and derived insights. It exists because
preview environments were previously discoverable only by digging through per-PR bot comments.

Production: <https://dev-dashboard.ilovecode33.fyi> — each PR also gets a per-branch preview worker
(`dev-dashboard-<slug>.workers.dev`) from `preview-dev-dashboard.yml`, with a Lighthouse summary
(mock-content labeling does not apply here; the dashboard renders live data).

## Data sources (server-side only)

| Section             | Source                                                                               |
| ------------------- | ------------------------------------------------------------------------------------ |
| Open PRs + checks   | GitHub API (`pulls`, per-head `check-runs`; optional `GH_TOKEN`, ETag-conditional)   |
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

## Secrets

The Worker reads runtime secrets injected at deploy time (`CF_API_TOKEN`, `CF_ACCOUNT_ID`, via
`--secrets-file` in `deploy-dev-dashboard.yml`): a Cloudflare API token scoped to **read** access
(Workers Scripts, D1, R2, Pages) for this account. The tokens never reach the browser; the page
exposes resource names and preview URLs only — no data, credentials, or response bodies from those
APIs.

Two more optional secrets, same injection path:

- `GH_TOKEN` (from repo secret `GH_DASHBOARD_TOKEN`): a fine-grained PAT with read-only
  Metadata/Pull requests/Checks on this repo. Without it, GitHub calls are unauthenticated and can
  hit the shared-egress rate limit (403); ETag caching keeps usage low but a token is the reliable
  config.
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
