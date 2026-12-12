# @ilovecode33/dev-dashboard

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
