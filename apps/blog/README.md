# @ilovecode33/blog

A small React Router single-page app that renders a blog using the shared UI and editor SDKs.

## What it demonstrates

The app is a three-route SPA (Posts at `/`, Services at `/services`, About at `/about`) wrapped in
`UIFoundation`, so surfaces, controls and motion all come from the shared design tokens. It renders:

- **Posts** — the home page fetches article summaries (`GET /posts`) from the separate
  `@ilovecode33/blog-api` Cloudflare Worker (`apps/blog-api`), then on `/posts/<slug>` fetches the
  raw Markdown (`GET /posts/<slug>`) and renders it client-side with `@ilovecode33/md-render` (date,
  **Markdown** badge, computed reading time, and sanitized HTML with heading anchors and tables).
  Loading spinners (`ActivityIndicator`), retry banners (`Banner`), and unknown-slug redirects keep
  API waits and failures handled cleanly.
- **Services** — a navigation hub that links out to shipped services (`blog` points to `/` on
  itself, `localhost` shows all four local dev apps, PR previews link to matching
  `pr-<N>.*.pages.dev` previews, and production omits apps without a production deployment). Cards
  are labelled through the app-level i18n module (`en`, `zh-TW`, `de`).
- **About** — a short page introducing the blog, plus grouped **Preferences** (language, theme, and
  accent controls, also i18n-driven) and **App info** showing the app version from `package.json`.
- **Site navigation** — a compact, centered, non-collapsible `DockNavigation` from
  `@ilovecode33/ui`. Links keep real `href`s for accessibility, while the router handles selection
  and navigation. Navigation lives in a single floating dock; there is no separate header or
  sidebar.

The dev server enables `historyApiFallback` so direct visits to client-side routes such as `/about`
serve `index.html`.

## Run locally

From the repository root (Bun 1.4.5, workspaces):

```bash
bun install
bunx turbo run dev --filter=@ilovecode33/blog...
```

The dev server listens on **port 3100** (see [`vite.config.ts`](vite.config.ts)) and defaults
`BLOG_API_URL` to `http://127.0.0.1:8787` during local dev
(`bunx turbo run dev --filter=@ilovecode33/blog-api...` starts the Worker there). Production builds
default to `https://api-blog.ilovecode33.fyi` and accept `PUBLIC_BLOG_API_URL` overrides (PR
previews use `https://ilovecode33-blog-api.2y6ddt55g7.workers.dev` so custom-domain DNS changes
cannot block a preview).

Common scripts from `package.json`: `dev`, `build`, `preview`, `typecheck`, `test`, `clean`.

## Dependencies

- Runtime: `@ilovecode33/md-render`, `@ilovecode33/ui`, `react`, `react-dom`, `react-router-dom`
  (v7). Article sources live separately in `@ilovecode33/blog-posts` and are served at runtime by
  [`@ilovecode33/blog-api`](../blog-api/README.md).
- Dev: `vite`, `@vitejs/plugin-react`, TypeScript and React types.

All `@ilovecode33/*` packages are workspace dependencies. Use the dependency-aware dev command
above; Turbo builds the libraries once and keeps their `build --watch` tasks running while this app
consumes their bundleless `dist`.

## Build and deployment

`bunx turbo run build --filter=@ilovecode33/blog` emits a static site to `apps/blog/dist`.

- `.github/workflows/deploy-blog.yml` deploys `dist` to Cloudflare Pages (project
  `ilovecode33-blog`) on pushes to `main`.
- `.github/workflows/preview-blog.yml` publishes a preview deployment for pull requests from the
  same repository and comments the URL on the PR.
- `public/_redirects` rewrites all paths to `/index.html` with a `200` so client-side routes work on
  Pages.
- `public/_headers` declares caching natively: hashed `/static/*` assets get
  `public, max-age=31536000, immutable`. HTML is intentionally not matched, so it keeps
  `max-age=0, must-revalidate` and every deployment serves fresh markup. No zone-level API
  configuration is needed.

## Rules and release process

- [`CHANGELOG.md`](CHANGELOG.md) — app release history.
- [Repository README](../../README.md) and [`RELEASING.md`](../../RELEASING.md) — monorepo overview
  and Changesets workflow.
- [AI rules index](../../packages/ai-rules/README.md),
  [component entry criteria](../../packages/ai-rules/02-ui/02-component-entry.md),
  [mobile-first](../../packages/ai-rules/01-design/02-mobile-first.md),
  [user-first](../../packages/ai-rules/01-design/03-user-first.md),
  [floating surfaces](../../packages/ai-rules/02-ui/01-floating-surfaces.md),
  [library and package rules](../../packages/ai-rules/03-architecture/03-library-packages.md).
- [`AGENTS.md`](../../AGENTS.md) — agent entry point for the repository.
