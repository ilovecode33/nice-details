# @ilovecode33/blog-api

Cloudflare Worker serving blog article summaries and raw Markdown documents from
`@ilovecode33/blog-posts`, decoupled from the `@ilovecode33/blog` frontend bundle.

## Endpoints

- `GET /health` — health check returning `{ "ok": true }`.
- `GET /posts` — returns `{ "posts": [{ slug, date, title, excerpt, readingMinutes }] }` ordered
  newest-first (summary metadata only, no full bodies or pre-rendered HTML).
- `GET /posts/:slug` — returns `{ slug, date, title, markdown }` as JSON (`404` when missing).
- `GET /posts/:slug.md` — returns the raw Markdown document (`text/markdown; charset=utf-8`).

All read endpoints emit permissive CORS (`*`) and short edge cache headers
(`max-age=60, s-maxage=300`).

## Run locally

```bash
bunx turbo run dev --filter=@ilovecode33/blog-api...   # local Worker on http://127.0.0.1:8787
bunx turbo run typecheck build test --filter=@ilovecode33/blog-api
```

## Deploy

Deployed via [`.github/workflows/deploy-blog-api.yml`](../../.github/workflows/deploy-blog-api.yml)
on pushes to `main` using `CLOUDFLARE_WORKERS_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`:

```bash
bunx turbo run build --filter=@ilovecode33/blog-api
cd apps/blog-api && bunx wrangler deploy
```

## URLs

- **Production**: `https://api-blog.ilovecode33.fyi` (Workers custom domain on
  `ilovecode33-blog-api`; add once under **Workers & Pages → ilovecode33-blog-api → Settings →
  Domains & Routes → Custom domain**).
- **Workers hostname / PR previews**: `https://ilovecode33-blog-api.2y6ddt55g7.workers.dev`.
