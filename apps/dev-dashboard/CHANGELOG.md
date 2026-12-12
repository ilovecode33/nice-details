# @ilovecode33/dev-dashboard

## 0.5.1

### Patch Changes

- 6c647df: Retry check-runs fetches unauthenticated when the configured token is rejected:
  fine-grained PATs have no `Checks` repository permission (that permission exists only for GitHub
  Apps), so a least-privilege dashboard token (Metadata/Pull requests/Issues read-only) gets a 403
  from `GET /commits/{sha}/check-runs` despite this repo being public — and public check-runs answer
  without authentication. ETag cache entries are now keyed separately for authenticated vs anonymous
  responses.

## 0.5.0

### Minor Changes

- 64a29bc: Link issues and PRs in both directions across the dashboard API, UI, and Markdown
  rendering: `pullRequests[].linkedIssueNumbers` is parsed from PR bodies
  (`Refs`/`Closes`/`Fixes`/`Resolves #<n>`, sorted and deduped), and `issues[].linkedPrNumbers`
  carries the reverse for open issues. Free-text `?q=` search matches linked numbers (`?q=%23204`),
  stale cached payloads are backfilled with empty arrays by `normalizeSummary`, and the OpenAPI
  schemas / llms.txt semantics document the new required fields. The UI shows 44pt linked-issue
  chips under PR titles and linked-PR chips under issue titles; Markdown tables gain "Linked issues"
  / "Linked PRs" columns.

## 0.4.0

### Minor Changes

- a346d9d: Surface open GitHub issues (the requirements/todo work queue) in the dashboard: new
  `issues` section in `/api/summary` (PR-shaped entries excluded by the Worker) and a focused
  `GET /api/issues` endpoint with `?label=`/`?author=`/`?q=` filters, OpenAPI/llms.txt coverage, an
  "Open issues" UI section with label badges, Markdown rendering, and derived insights
  (`untriaged-issues`, `stale-issues`). The issues fetch degrades independently as `issuesError`.
  Also establishes the issues-as-workflow process in the ai-rules (`09-issues-workflow.md`,
  AGENTS.md, git-workflow cross-reference) with GitHub issue templates (feature/bug/todo) requiring
  `type:*` labels and acceptance criteria.

## 0.3.0

### Minor Changes

- a4ae197: Make the dashboard consumable by AI agents without executing the SPA: canonical JSON API
  (`/api/summary`, now `apiVersion: 1`) with focused endpoints (`/api/pull-requests`,
  `/api/production`, `/api/insights`, `/api/groups`, `/api/groups/{slug}`, `/api/health`), section
  selection and query filters (`?sections=`, `?pr=`, `?checks=`, `?app=`, `?slug=`, `?q=`), Markdown
  rendering via content negotiation (`Accept: text/markdown`, `?format=md|txt`, also on `/` for
  non-browser agents), an OpenAPI 3.1 description at `/api/openapi.json`, `llms.txt`/`robots.txt`
  discovery documents, CORS + ETag conditional GETs, structured JSON error envelopes (400/404/405),
  and `Link` discovery headers. Branch groups now carry `kind`
  (`production`/`shared-preview`/`branch`) and `permanent` flags — production and shared-preview
  groups are tagged **Permanent** in the UI — and insights carry stable `id` codes. The summary
  build also parallelizes the GitHub fetch with the Cloudflare inventory (and the Cloudflare lists
  with each other), roughly halving cold-build time. The frontend conventions document the
  machine-readable dashboard requirements.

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
