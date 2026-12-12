# @ilovecode33/dev-dashboard

## 0.2.1

### Patch Changes

- acaf892: Let the dashboard Refresh button bypass the colo summary cache (`/api/summary?fresh=1`
  skips the Cache API read but still rewrites it), so manual refresh actually revalidates GitHub
  state instead of returning the ≤5-minute cached copy. The Cache API layer itself stays: with
  `GH_TOKEN` now configured it is a latency/resilience cache rather than the primary rate-limit
  defence.

## 0.2.0

### Minor Changes

- 82a53da: Add the Dev Dashboard (`apps/dev-dashboard`, served at `dev-dashboard.ilovecode33.fyi`):
  a single-page internal index of what is running where — production environments from the app
  registry, live per-branch previews discovered from Cloudflare Workers/Pages, open PRs with check
  status from the GitHub API, a D1/R2/Workers resource inventory, and links into the repo knowledge
  base. Data is aggregated server-side (the Cloudflare token stays in Worker secrets; every source
  degrades independently). Includes preview/deploy workflows mirroring the existing Worker patterns
  (per-branch preview workers, Lighthouse on preview and production), covered by the
  `lighthouse-coverage` check.
