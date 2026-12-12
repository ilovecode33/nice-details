---
"@ilovecode33/dev-dashboard": minor
---

Make the dashboard consumable by AI agents without executing the SPA: canonical JSON API
(`/api/summary`, now `apiVersion: 1`) with focused endpoints (`/api/pull-requests`,
`/api/production`, `/api/insights`, `/api/groups`, `/api/groups/{slug}`, `/api/health`), section
selection and query filters (`?sections=`, `?pr=`, `?checks=`, `?app=`, `?slug=`, `?q=`), Markdown
rendering via content negotiation (`Accept: text/markdown`, `?format=md|txt`, also on `/` for
non-browser agents), an OpenAPI 3.1 description at `/api/openapi.json`, `llms.txt`/`robots.txt`
discovery documents, CORS + ETag conditional GETs, structured JSON error envelopes (400/404/405),
and `Link` discovery headers. Branch groups now carry `kind`
(`production`/`shared-preview`/`branch`) and `permanent` flags — production and shared-preview
groups are tagged **Permanent** in the UI — and insights carry stable `id` codes. The summary build
also parallelizes the GitHub fetch with the Cloudflare inventory (and the Cloudflare lists with each
other), roughly halving cold-build time. The frontend conventions document the machine-readable
dashboard requirements.
