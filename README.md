# @ilovecode33/nice-details

A Bun + Turborepo monorepo of personal apps and the shared libraries behind them. Every npm package
uses the `@ilovecode33/` scope, apps build with Vite 8, and libraries build with tsdown in unbundled
mode; runtime imports resolve through each library's built `dist`.

Rules live in [`AGENTS.md`](AGENTS.md) and the [`packages/ai-rules/`](packages/ai-rules/README.md)
workspace — linked here, not repeated (see
[`04-written-rules-are-expensive.md`](packages/ai-rules/01-design/04-written-rules-are-expensive.md)).

## Projects

- **UI design system** — [`@ilovecode33/ui`](packages/ui/README.md) (components/hooks),
  [`ui-core`](packages/ui-core/README.md) (framework-neutral contracts),
  [`ui-tokens`](packages/ui-tokens/README.md) (token source of truth + CSS/JSON/Swift generators),
  [`ui-types`](packages/ui-types/README.md) (shared types by domain) — a Changesets `fixed` group
  that versions together — plus [`ui-swift`](packages/ui-swift/README.md) (SwiftUI mirror, not an
  npm workspace) and [`@ilovecode33/ui-landing`](apps/ui-landing/README.md) (component gallery, port
  3200).

- **Blog** — [`@ilovecode33/blog`](apps/blog/README.md) (React Router SPA, port 3100),
  [`blog-api`](apps/blog-api/README.md) (Worker serving posts, port 8787),
  [`blog-posts`](packages/blog-posts/README.md) (Markdown sources in `posts/*.md`), and
  [`md-render`](packages/md-render/README.md) (Markdown → HTML, incl. Mermaid flowcharts). Deployed
  by [`deploy-blog.yml`](.github/workflows/deploy-blog.yml) to Cloudflare Pages on pushes to `main`,
  with per-PR previews; the SPA fallback rewrite is generated at build time and cache headers live
  in [`apps/blog/public/_headers`](apps/blog/public/_headers) (details in the
  [blog README](apps/blog/README.md)).

- **Image & cat galleries** — [`@ilovecode33/image-gallery`](apps/image-gallery/README.md) (photo
  wall + console, port 3202), [`image-gallery-api`](apps/image-gallery-api/README.md) (Rust
  HTTP/WebSocket backend, port 3001), [`@ilovecode33/cat-gallery`](apps/cat-gallery/README.md)
  (Worker + D1/R2, port 3203), [`image-gallery-shared`](packages/image-gallery-shared/README.md)
  (protobuf contracts), [`image-gallery-r2`](packages/image-gallery-r2/README.md) (R2 manifests),
  and [`photo-wall`](packages/photo-wall/README.md) (procedural layout generator).

- **OKR** — [`@ilovecode33/okr-web`](apps/okr-web/README.md) (port 3201, production at
  <https://okr.ilovecode33.fyi>), [`okr-realtime`](apps/okr-realtime/README.md) (sync Worker at
  <https://sync.ilovecode33.fyi>), and [`okr-shared`](packages/okr-shared/README.md) (domain model).

- **Editor** — [`@ilovecode33/editor-app`](apps/editor/README.md) (WYSIWYG demo, port 3000) on
  [`editor-core`](packages/editor-core/README.md) (framework-agnostic Lexical SDK).

- **Auth & dev dashboard** — [`@ilovecode33/auth-gatekeeper`](apps/auth-gatekeeper/README.md)
  (passkey login portal, port 3204) with [`auth-passkey`](packages/auth-passkey/README.md) (WebAuthn
  ceremonies + D1 store), and [`@ilovecode33/dev-dashboard`](apps/dev-dashboard/README.md)
  (production/preview/PR/issue observability at <https://dev-dashboard.ilovecode33.fyi>, with a
  machine-readable JSON/Markdown API — see its `llms.txt`).

- **Infra & shared libraries** — [`ai-rules`](packages/ai-rules/README.md) (rule index),
  [`repo-rules`](packages/repo-rules/README.md) (executable invariants behind `check:rules`),
  [`logger`](packages/logger/README.md), [`telemetry`](packages/telemetry/README.md),
  [`persistence`](packages/persistence/README.md) (IndexedDB), [`query`](packages/query/README.md)
  (SWR cache), [`browser-export`](packages/browser-export/README.md) (ZIP helpers),
  [`state-machine`](packages/state-machine/README.md), and
  [`app-updates`](packages/app-updates/README.md) (version checks + service worker). CI/deploy
  workflows live in [`.github/workflows/`](.github/workflows), shared scripts in
  [`scripts/`](scripts).

## Development

```bash
bun install
bunx turbo run dev --filter=@ilovecode33/ui-landing...   # one app (+ its libs, watched) — port per section above
bunx turbo run typecheck build test                      # full graph, cached in .turbo
bun run format && bun run lint:code && bun run check:md && bun run check:rules
bun run test:coverage                                    # tests + coverage-baseline gate
bun run changeset                                        # author a changeset (see RELEASING.md)
```

`bun run dev|typecheck|build|test|clean` are top-level Turbo aliases (wiring in
[`turbo.json`](turbo.json)). Versions and changelogs live in each workspace's `package.json` /
`CHANGELOG.md`; internal dependents get at least a patch bump automatically.

## Caching

Turbo hashes tasks from narrow, package-scoped inputs (`tsconfig.base.json`, shared test/tooling
config, plus app-only `PUBLIC_*` env and `.changeset/*.md` overrides in `apps/blog`/`apps/okr-web`)
and restores declared outputs on a hit. The remote cache is primary on CI — workflows forward
`TURBO_TOKEN` + `TURBO_TEAM` (Vercel) or `TURBO_API` (self-hosted) from their top-level `env:`;
without a token, [`.github/actions/turbo-cache`](.github/actions/turbo-cache/action.yml) falls back
to the GitHub Actions file cache, and `.turbo/cache` covers local runs. Full matrix, setup, and
pitfalls:
[`07-caching-and-remote-cache.md`](packages/ai-rules/04-workflow/07-caching-and-remote-cache.md).

## Workflow & conventions

- Work cycles **issue → PR (to `preview`, `Refs #<n>`) → promotion PR to `main` (`release` label,
  `Closes #<n>`) → production**, observed by the dev dashboard; every PR maintains an
  `Entries in this PR (maintained)` comment. Details:
  [`09-issues-workflow.md`](packages/ai-rules/04-workflow/09-issues-workflow.md); narrative:
  [`how-i-cycle-work.md`](packages/blog-posts/posts/how-i-cycle-work.md).
- Releases and changesets: [`RELEASING.md`](RELEASING.md) +
  [`02-changesets.md`](packages/ai-rules/04-workflow/02-changesets.md).
- Everything else (design, mobile/UI, architecture, toolchain, task graphs): start from
  [`AGENTS.md`](AGENTS.md) and the [rule index](packages/ai-rules/README.md) — each workspace's own
  `README.md` (linked above) covers its local setup.
