# @ilovecode33/nice-details

A Bun/Turborepo monorepo pairing three frontend apps with shared, publishable UI and editor
libraries.

Documentation is English by default. Design and agent rules live in [`AGENTS.md`](AGENTS.md) and the
[`packages/ai-rules/`](packages/ai-rules/README.md) workspace; they are linked below, not repeated
here.

## Structure

```text
apps/
  blog/          # @ilovecode33/blog — React Router blog consuming @ilovecode33/blog-api and rendering Markdown client-side (port 3100)
  blog-api/      # @ilovecode33/blog-api — Cloudflare Worker serving article summaries & raw Markdown from @ilovecode33/blog-posts (port 8787)
  editor/        # @ilovecode33/editor-app — minimal WYSIWYG demo built on editor-core (port 3000)
  image-gallery/ # @ilovecode33/image-gallery — photo wall display + control console, realtime (port 3202)
  image-gallery-api/ # Rust backend for image-gallery — HTTP/WebSocket API and transcode worker (port 3001, Cargo workspace)
  cat-gallery/   # @ilovecode33/cat-gallery — cat photo gallery on Cloudflare: Worker + D1 catalog + R2 variants, web admin at /admin (port 3203)
  auth-gatekeeper/ # @ilovecode33/auth-gatekeeper — unified passkey login portal: apps redirect here, exchange a one-time code, and mint their own session (port 3204)
  ui-landing/    # @ilovecode33/ui-landing — internal component gallery for @ilovecode33/ui (port 3200)
packages/
  ai-rules/      # @ilovecode33/ai-rules — private, unpublished workspace indexing AI rules as topic-based Markdown
  app-updates/   # @ilovecode33/app-updates — deployment version checks, one-click update, and a shared service worker
  blog-posts/    # @ilovecode33/blog-posts — pure Markdown blog articles (`posts/*.md`) for @ilovecode33/blog
  editor-core/   # @ilovecode33/editor-core — framework-agnostic Lexical SDK with a small typed controller
  image-gallery-shared/ # @ilovecode33/image-gallery-shared — gallery protobuf schema, generated types, and frontend contracts
  image-gallery-r2/  # @ilovecode33/image-gallery-r2 — static R2 manifest strategy plugin (read-side GallerySource)
  auth-passkey/      # @ilovecode33/auth-passkey — passkey (WebAuthn) gatekeeper ceremonies + D1 credential/challenge store
  md-render/     # @ilovecode33/md-render — marked-based Markdown to HTML for article content
  photo-wall/    # @ilovecode33/photo-wall — seedable, procedural framed-photo layout generator and renderer
  state-machine/ # @ilovecode33/state-machine — minimal typed state machine shared by gesture and UI logic
  ui/            # @ilovecode33/ui — React component and hook library, renderer over tokens and contracts
  ui-core/       # @ilovecode33/ui-core — framework-neutral reducers and portable component contracts
  ui-tokens/     # @ilovecode33/ui-tokens — single source of truth for token values, with CSS/JSON/Swift generators
  ui-types/      # @ilovecode33/ui-types — shared, framework-portable TypeScript types grouped by domain
  ui-swift/      # SwiftUI skeleton mirroring the UI contracts — a Swift package, NOT an npm workspace
```

Every npm package uses the `@ilovecode33/` scope. Apps build with Vite 8 (HMR + Rolldown); libraries
build with tsdown in unbundled mode (`unbundle: true`, ESM + `.d.ts` + per-module CSS). Runtime
imports resolve through each dependency library's built `dist` (only `apps/ui-landing` keeps
`tsconfig.json` `paths` for API-doc generation, while Vite ignores `paths`). Run an app with the
dependency-aware filter (`--filter=<app>...`) so Turbo builds the libraries once and keeps their
`tsdown --watch` tasks running.

## Common commands

```bash
bun install
bun run dev                                             # all apps
bunx turbo run dev --filter=@ilovecode33/editor-app...  # editor — port 3000
bunx turbo run dev --filter=@ilovecode33/blog...        # blog — port 3100
bunx turbo run dev --filter=@ilovecode33/ui-landing...  # component gallery — port 3200
bunx turbo run dev --filter=@ilovecode33/okr-web...     # personal OKRs — port 3201
bunx turbo run dev --filter=@ilovecode33/image-gallery... # photo wall — port 3202 (Rust backend: cargo run -p gallery-api in apps/image-gallery-api)
bunx turbo run typecheck build                          # typecheck + topological build, cached in .turbo
bunx turbo run test                                     # all packages that define a test task
bun run test:coverage                                   # tests with coverage + baseline gate
bun run coverage:update                                 # regenerate floors after intentional gains
bun run format                                          # format code, styles, JSON, YAML, and Markdown (Oxfmt)
bun run check:md                                        # check formatting (oxfmt --check) and Markdown lint
bun run lint:code                                       # lint TypeScript/TSX with Oxlint (--deny-warnings)
bun run changeset                                      # author a changeset interactively
bun run check:changesets                               # changeset status since origin/main
bun run version:packages                               # consume changesets, bump versions, rewrite changelogs
```

`bun run typecheck`, `bun run build`, `bun run test` and `bun run clean` are top-level Turbo
aliases; see [`turbo.json`](turbo.json) for task wiring. Every tested workspace runs its specs with
Vitest via [`vitest.shared.mts`](vitest.shared.mts) and
[`scripts/vitest-setup.ts`](scripts/vitest-setup.ts). `bun run test:coverage` adds v8 lcov coverage
and checks every workspace and the system total against the floors in
[`coverage-baseline.json`](coverage-baseline.json); CI runs the same gate. Versioning and changelogs
are managed with Changesets, as described in [`RELEASING.md`](RELEASING.md).

## Caching

Turbo hashes each task from the files in its package, the outputs of the tasks it depends on, the
task definition, and the `inputs` / `env` lists below. A hash that was seen before replays the
recorded logs and restores the declared `outputs` instead of running the task again.

| Task        | Shared inputs (`turbo.json`)                                             | Package overrides (`apps/*/turbo.json`)                                      | Outputs       |
| ----------- | ------------------------------------------------------------------------ | ---------------------------------------------------------------------------- | ------------- |
| `build`     | `tsconfig.base.json`, `scripts/tsdown-lib.mjs`, `scripts/vite-plugins.*` | `blog`/`okr-web`: `PUBLIC_*` env, `resolve-app-version.*`, `.changeset/*.md` | `dist/**`     |
| `typecheck` | `tsconfig.base.json`, `types/vitest.d.ts`                                | apps add `vite-plugins.d.mts`, `resolve-app-version.d.mts`                   | none (logs)   |
| `test`      | `vitest.shared.mts`, `types/vitest.d.ts`, `scripts/vitest-setup.ts`      | —                                                                            | `coverage/**` |

The list is deliberately narrow and scoped per package: editing `README.md` or
`scripts/check-coverage.ts` keeps every cache entry, editing `vitest.shared.mts` only invalidates
`test`, and editing `tsconfig.base.json` invalidates `build` + `typecheck` (+ `test` through
`^build`). `PUBLIC_PR_NUMBER`, `PUBLIC_SYNC_URL`, `PUBLIC_APP_VERSION`, and `.changeset/*.md` live
exclusively in `apps/blog/turbo.json` and `apps/okr-web/turbo.json`, so preview PR variables or
changesets only invalidate the owning app while shared packages hit cache cleanly. See
[`07-caching-and-remote-cache.md`](packages/ai-rules/04-workflow/07-caching-and-remote-cache.md).

### Remote cache

The remote cache is the one that matters on CI: a runner starts with an empty disk, so without it
every job rebuilds the whole graph. Turbo asks the remote first and keeps `.turbo/cache` as a second
level, so one hit is shared by your machine, pull requests, and deploys.

**Vercel Remote Cache** (hosted, free for small teams):

```bash
bunx turbo login        # one browser round-trip; the token lands in ~/.turbo/config.json
bunx turbo link         # picks the team scope for this repository
bunx turbo run build --dry=json | jq .user   # shows the linked user/team
```

Then add two repository secrets — `TURBO_TOKEN` (printed by `turbo login`, or a Vercel access token)
and `TURBO_TEAM` (the team slug) — and CI reads the same cache you do. Leave `TURBO_API` empty for
Vercel.

**Self-hosted** (`ducktors/turborepo-remote-cache`, for example on Cloudflare Workers + R2, which
this repository already uses for Pages and the realtime Worker):

- repository variable `TURBO_API` = `https://<worker-host>`, secrets `TURBO_TOKEN` and `TURBO_TEAM`;
- optional `TURBO_REMOTE_CACHE_SIGNATURE_KEY` plus `"remoteCache": { "signature": true }` in
  [`turbo.json`](turbo.json) so artifacts are verified end to end.

Every workflow already forwards those values from its top-level `env:` block, so configuring the
secret is the whole change: with a token the remote is used and the GitHub Actions file cache is
skipped, while empty values leave remote caching `disabled` and the file cache takes over. Forks
cannot read secrets, so their pull requests fall back to the file cache — expected.

Verify a hit by dropping the local cache and rebuilding; turbo reports `>>> FULL TURBO` and the
tasks are downloaded instead of executed:

```bash
bun run cache:clean
bun run build           # artifacts come from the remote cache
```

### Local cache

Without a remote (offline, or before `turbo login`) `.turbo/cache` still caches every task:

```bash
bun run build          # 4.0 s cold
bun run build          # 0.01 s — ">>> FULL TURBO"
bun run typecheck      # 3.0 s cold → 0.01 s
bun run test           # 5.6 s cold → 0.01 s
bunx turbo run build --dry=json | jq '.tasks[] | {taskId, hash}'   # inspect hashes
bun run cache:clean    # drop it when a hash looks wrong
```

Use `--force` only to verify that a task really runs; it bypasses both cache levels. Pass-through
arguments are part of the hash, so `turbo run test` and
`turbo run test -- --coverage --coverage-reporter=lcov` keep separate entries — a plain test run can
never be replayed into the coverage job.

### GitHub Actions fallback

[`.github/actions/turbo-cache`](.github/actions/turbo-cache/action.yml) runs after `setup-bun` in
every workflow. It caches `~/.bun/install/cache` by `bun.lock` and, unless the caller passes
`remote: true` (job-level `env` is not visible inside a composite action, so each job forwards
`${{ env.TURBO_TOKEN != '' }}`), `.turbo/cache` keyed by `runner.os`, a per-job `scope`,
[`bun.lock`](bun.lock), `turbo.json` + `apps/*/turbo.json`, and the commit SHA, with `restore-keys`
falling back to broader prefixes. Each job saves its own entry, so a push only re-runs the tasks
whose inputs changed, and a pull request warms the cache that the `deploy-*` workflows reuse after
merge.

## Workspaces, versions and READMEs

All npm workspaces have a README, as does the Swift package. Versions below are the current ones.

| Workspace                                                                      | Version | README                                     |
| ------------------------------------------------------------------------------ | ------- | ------------------------------------------ |
| [`@ilovecode33/blog`](apps/blog/README.md)                                     | 0.4.2   | App                                        |
| [`@ilovecode33/blog-api`](apps/blog-api/README.md)                             | 0.1.0   | Worker                                     |
| [`@ilovecode33/editor-app`](apps/editor/README.md)                             | 0.1.1   | App                                        |
| [`@ilovecode33/image-gallery`](apps/image-gallery/README.md)                   | 0.1.0   | App                                        |
| [`@ilovecode33/cat-gallery`](apps/cat-gallery/README.md)                       | 0.1.0   | App                                        |
| [`@ilovecode33/auth-gatekeeper`](apps/auth-gatekeeper/README.md)               | 0.1.0   | Worker                                     |
| `gallery-api` (`apps/image-gallery-api`)                                       | —       | [README](apps/image-gallery-api/README.md) |
| [`@ilovecode33/ui-landing`](apps/ui-landing/README.md)                         | 0.1.1   | App                                        |
| [`@ilovecode33/okr-web`](apps/okr-web/README.md)                               | 0.1.0   | App                                        |
| [`@ilovecode33/okr-realtime`](apps/okr-realtime/README.md)                     | 0.1.0   | Worker                                     |
| [`@ilovecode33/ai-rules`](packages/ai-rules/README.md)                         | 0.1.1   | Rule index                                 |
| [`@ilovecode33/app-updates`](packages/app-updates/README.md)                   | 0.0.0   | Library                                    |
| [`@ilovecode33/blog-posts`](packages/blog-posts/README.md)                     | 0.1.0   | Library                                    |
| [`@ilovecode33/editor-core`](packages/editor-core/README.md)                   | 0.1.1   | SDK                                        |
| [`@ilovecode33/image-gallery-shared`](packages/image-gallery-shared/README.md) | 0.1.0   | Library                                    |
| [`@ilovecode33/image-gallery-r2`](packages/image-gallery-r2/README.md)         | 0.1.0   | Library                                    |
| [`@ilovecode33/md-render`](packages/md-render/README.md)                       | 0.0.0   | Library                                    |
| [`@ilovecode33/okr-shared`](packages/okr-shared/README.md)                     | 0.1.0   | Library                                    |
| [`@ilovecode33/persistence`](packages/persistence/README.md)                   | 0.1.0   | Library                                    |
| [`@ilovecode33/state-machine`](packages/state-machine/README.md)               | 0.0.0   | Library                                    |
| [`@ilovecode33/photo-wall`](packages/photo-wall/README.md)                     | 0.2.0   | Library                                    |
| [`@ilovecode33/ui`](packages/ui/README.md)                                     | 0.3.1   | Library                                    |
| [`@ilovecode33/ui-core`](packages/ui-core/README.md)                           | 0.3.1   | Library                                    |
| [`@ilovecode33/ui-tokens`](packages/ui-tokens/README.md)                       | 0.3.1   | Library                                    |
| [`@ilovecode33/ui-types`](packages/ui-types/README.md)                         | 0.3.1   | Library                                    |
| `UISwift` (`packages/ui-swift`)                                                | —       | [README](packages/ui-swift/README.md)      |

The four `ui*` packages are a Changesets `fixed` group and always upgrade together; internal
dependents receive at least a patch bump automatically.

## Where to find what

| Need                                                        | Go to                                                                                                                                                                                                                                          |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Agent entry point, repo rules, definition of done           | [`AGENTS.md`](AGENTS.md)                                                                                                                                                                                                                       |
| Rule index and scope table                                  | [`packages/ai-rules/README.md`](packages/ai-rules/README.md)                                                                                                                                                                                   |
| Design principles, mobile-first, touch-first                | [`01-design-principles.md`](packages/ai-rules/01-design/01-design-principles.md), [`02-mobile-first.md`](packages/ai-rules/01-design/02-mobile-first.md), [`03-user-first.md`](packages/ai-rules/01-design/03-user-first.md)                   |
| Frontend project conventions (CSS Modules, same-name files) | [`01-frontend-project.md`](packages/ai-rules/03-architecture/01-frontend-project.md)                                                                                                                                                           |
| Formatting and Markdown documentation                       | [`04-markdown-documentation.md`](packages/ai-rules/04-workflow/04-markdown-documentation.md), `bun run format`, `bun run check:md`                                                                                                             |
| Component entry / release exit / PR checklist               | [`02-component-entry.md`](packages/ai-rules/02-ui/02-component-entry.md), [`03-release-exit.md`](packages/ai-rules/02-ui/03-release-exit.md), [`05-pr-checklist.md`](packages/ai-rules/02-ui/05-pr-checklist.md)                               |
| Floating surfaces, drag deformation, shared library rules   | [`01-floating-surfaces.md`](packages/ai-rules/02-ui/01-floating-surfaces.md), [`06-drag-deformation.md`](packages/ai-rules/02-ui/06-drag-deformation.md), [`03-library-packages.md`](packages/ai-rules/03-architecture/03-library-packages.md) |
| Deprecation policy                                          | [`04-deprecation.md`](packages/ai-rules/02-ui/04-deprecation.md)                                                                                                                                                                               |
| Component gallery and real usage scenarios                  | [`apps/ui-landing/README.md`](apps/ui-landing/README.md) — the **Component details** section, port 3200                                                                                                                                        |
| Component roadmap and platform-neutral architecture         | [`packages/ui/ROADMAP.md`](packages/ui/ROADMAP.md)                                                                                                                                                                                             |
| Release workflow and changeset rules                        | [`RELEASING.md`](RELEASING.md), [`02-changesets.md`](packages/ai-rules/04-workflow/02-changesets.md), [`.changeset/config.json`](.changeset/config.json)                                                                                       |
| Release history                                             | Each workspace's `CHANGELOG.md`, e.g. [`packages/ui/CHANGELOG.md`](packages/ui/CHANGELOG.md)                                                                                                                                                   |

## Blog deployment

The blog is deployed to Cloudflare Pages by
[`.github/workflows/deploy-blog.yml`](.github/workflows/deploy-blog.yml) on pushes to `main`; pull
requests get a preview deployment from
[`.github/workflows/preview-blog.yml`](.github/workflows/preview-blog.yml). Client-side routing for
direct visits to `/about` uses [`apps/blog/public/_redirects`](apps/blog/public/_redirects). Caching
is declared in [`apps/blog/public/_headers`](apps/blog/public/_headers): only hashed `/static/*`
assets get a one-year immutable cache. HTML is intentionally not matched, so it keeps Pages'
`max-age=0, must-revalidate` and every deployment refreshes immediately — no extra API token or
zone-level configuration is required. The ui-landing component gallery has the same PR preview
support: [`.github/workflows/preview-ui-landing.yml`](.github/workflows/preview-ui-landing.yml)
deploys each PR build to the `ilovecode33-ui` Pages project under `pr-<PR number>` and comments the
URL on the PR. Its production deployment is not enabled yet; see
[`apps/ui-landing/DEPLOYMENT.md`](apps/ui-landing/DEPLOYMENT.md). The OKR web app also gets PR
previews through [`.github/workflows/preview-okr-web.yml`](.github/workflows/preview-okr-web.yml) on
the `ilovecode33-okr-web` Pages project. Production deploys from `main` to
`https://okr.ilovecode33.fyi`, with realtime sync served by the
[`@ilovecode33/okr-realtime`](apps/okr-realtime/README.md) Worker at `https://sync.ilovecode33.fyi`;
setup details live in [`apps/okr-web/DEPLOYMENT.md`](apps/okr-web/DEPLOYMENT.md).
