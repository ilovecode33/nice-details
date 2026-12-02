---
date: 2026-12-02
---

# How this monorepo splits work between Bun, Turborepo, and the Vite toolchain

> **Core thesis:** One binary does not have to do everything. ==Let Bun handle installs, Turborepo
> handle the workspace graph, and the Vite toolchain handle everything else.==

Earlier notes in this repo explored an all-in-one Bun setup and a temporary migration of unit tests
to `bun test`. Both were written before we removed Rspack, Rsbuild, Rslib, and Rstest and converged
on our current architecture. This post replaces those two notes with the real boundaries running in
production today.

## 1. Architecture at a glance

| Layer                 | Choice                              | Primary config / entry                                  | Responsibility boundary                                           |
| --------------------- | ----------------------------------- | ------------------------------------------------------- | ----------------------------------------------------------------- |
| Package manager       | **Bun (`1.4.5`)**                   | `package.json`, `bun.lock`                              | Fast installs, `workspace:*` linking, `bunx`, utility scripts     |
| Monorepo task runner  | **Turborepo**                       | `turbo.json`, `apps/*/turbo.json`                       | Topological `dependsOn: ["^build"]` ordering and scoped caching   |
| Frontend bundling     | **Vite 8** (`@vitejs/plugin-react`) | `apps/*/vite.config.ts`, `apps/*/index.html`            | React HMR, `assetsDir: "static"`, `manualChunks`                  |
| Shared libraries      | **tsdown** (`@tsdown/css`)          | `packages/*/tsdown.config.ts`, `scripts/tsdown-lib.mjs` | Unbundled ESM modules, `.d.ts` declarations, CSS Module splitting |
| Unit tests & coverage | **Vitest** (`@vitest/coverage-v8`)  | `vitest.shared.mts`, `scripts/vitest-setup.ts`          | `happy-dom`, shared Vite plugins, V8 LCOV baseline checks         |
| Static linting        | **Oxlint** (`--deny-warnings`)      | `.oxlintrc.json`                                        | Decoupled AST linting across TS, React, Unicorn, OXC, and Vitest  |
| Formatting & Markdown | **Oxfmt** + `markdownlint-cli2`     | `.oxfmtrc.json`, `.markdownlint-cli2.jsonc`             | Consistent formatting across code, CSS, JSON, YAML, and Markdown  |
| Typechecking          | **TypeScript 7** (`tsc --noEmit`)   | `tsconfig.base.json`, `<workspace>/tsconfig.json`       | Isolated typechecking decoupled from linting and bundling         |
| Workers & browser E2E | **Wrangler** + **Playwright**       | `apps/*/wrangler.jsonc`, `e2e/playwright.config.ts`     | Cloudflare Worker bundling/dev and `vite preview` browser tests   |

## 2. Why Bun stops at installation and scripts

**Bun is our fastest lever for dependency resolution and CLI ergonomics, not a monolith.** Pinning
**Bun 1.4.5** in `devEngines.packageManager` gives us deterministic `bun install --frozen-lockfile`,
a readable text `bun.lock`, `workspace:*` resolution across `apps/*` and `packages/*`, and direct
execution of root maintenance scripts such as `scripts/check-coverage.ts`.

**Turborepo turns that workspace graph into cached, dependency-safe execution.** Root `turbo.json`
defines topological `^build` dependencies across `build`, `typecheck`, `test`, and `dev`, while
`apps/*/turbo.json` isolates app-only inputs (`PUBLIC_PR_NUMBER`, `PUBLIC_BLOG_API_URL`,
`PUBLIC_SYNC_URL`, `PUBLIC_APP_VERSION`, `.changeset/*.md`) so preview builds never bust shared
library caches.

In CI (`CI/verify`), GitHub Actions installs both **Bun 1.4.5** and **Node.js 24** so Node-shebang
CLIs in the Vite ecosystem run identically across every runner.

## 3. Why the Vite toolchain handles everything else

### 3.1 Why we do not bundle with `bun build`

1. **Shared packages require unbundled modules, `.d.ts` files, and per-component CSS.** Every
   library in `packages/*` builds through `scripts/tsdown-lib.mjs` with `unbundle: true`,
   `format: ["esm"]`, `dts: { tsgo: false }`, and `clean: false`, while UI libraries add
   `css: { splitting: true, inject: true }`. Per-module outputs preserve tree-shaking and keep live
   `tsdown --watch` rebuilds safe without wiping `dist/`, whereas `bun build` targets bundled
   outputs without native `.d.ts` generation.
2. **Apps depend on Vite 8 HMR, static layout, and `manualChunks`.** Each frontend app (`apps/blog`,
   `apps/editor`, `apps/okr-web`, `apps/ui-landing`) relies on React Fast Refresh in `dev`, builds
   hashed assets into `assetsDir: "static"` for Cloudflare Pages `_headers`, and tunes long-lived
   vendor splits — such as `resolveChunkName` in `apps/okr-web/vite.config.ts` isolating
   `lib-react`, `lib-zod`, `lib-icons`, `lib-ui`, and `lib-domain`.
3. **One plugin contract serves Vite, `tsdown`, and Vitest together.** Plain ESM plugins in
   `scripts/vite-plugins.mjs` (`htmlTagsPlugin`, `markdownRawPlugin`, `copyFilesPlugin`, and
   `blogPostsCatalogPlugin`) run identically across app builds, library builds, and tests —
   ==avoiding a duplicate `Bun.plugin` layer for virtual modules, `.md` imports, and service
   workers=={accent}.

### 3.2 Why Vitest replaced our `bun test` experiment

When we moved off Rstest and Rspack, we briefly tried running specs directly on `bun test` with a
shared preload (`scripts/bun-test-preload.ts`). In practice, bridging a standalone test runner back
to frontend build conventions became pure overhead:

- **CSS Modules required a regex shim.** Without Vite's CSS pipeline, importing `*.module.css`
  returned `{}` until we wrote a custom `Bun.plugin` to synthesize identity class names.
- **DOM and timer lifecycle leaked across files.** `happy-dom` kept processes alive unless
  `GlobalRegistrator.unregister()` was awaited manually, globals bled theme attributes across
  suites, and helpers like `stubGlobal` and `mockThrow` had to be re-implemented.
- **LCOV shape and strict mock inference fought existing tests.** Unannotated mocks broke call-site
  typing and LCOV omitted branch coverage while counting the preload script itself.

==A bundler-aligned test runner eliminates custom shims== by sharing the app's own module graph.
Moving to **Vitest** reduced the shared environment to two short files:

- `vitest.shared.mts` enables `happy-dom`, `classNameStrategy: "non-scoped"`, `markdownRawPlugin()`,
  and `v8` LCOV reporting checked against `coverage-baseline.json`.
- `scripts/vitest-setup.ts` resets DOM attributes and storage before tests, restores real timers,
  calls `cleanup()`, and runs `vi.unstubAllGlobals()` in 20 lines.

### 3.3 Why we use Oxlint instead of `rslint`

For static linting, this repository runs **Oxlint** (`oxlint --deny-warnings .`) rather than
**rslint**:

- **Decoupled from `typescript-go` (`tsgo`).** `rslint` binds linting closely to `typescript-go`,
  coupling AST traversal and rule execution to a single Go compiler frontend. ==Oxlint keeps linting
  decoupled on Oxc's Rust AST=={accent}, while full typechecking stays isolated in each workspace's
  cached `typecheck` task (`tsc --noEmit`). Even `scripts/tsdown-lib.mjs` explicitly sets
  `dts: { tsgo: false }` rather than locking build steps to `tsgo`.
- **Framework and test rules ready out of the box.** `.oxlintrc.json` activates `typescript`,
  `unicorn`, `oxc`, `react` (`react/rules-of-hooks`), and `vitest` in one repository-wide config.
- **Shared Oxc / Vite family.** Oxlint pairs directly with **Oxfmt** (handling TS, CSS, JSON, YAML,
  and Markdown alongside `markdownlint-cli2`) and sits cleanly in the same toolchain family as Vite
  8 and tsdown rather than the historical `Rs*` tools we left behind.

## 4. What intentionally stays outside Vite

- **Cloudflare Workers (`apps/blog-api`, `apps/okr-realtime`)** build and run locally with
  `wrangler` to mirror edge bindings and Durable Objects, while still running unit specs under
  `vitest`. Static frontends remain pure Vite 8 SPAs on Cloudflare Pages.
- **End-to-end browser verification** runs with **Playwright** against built `vite preview` servers
  configured in `e2e/playwright.config.ts`.

## Key takeaways

- **Let Bun own speed where package managers shine:** installation, `bun.lock`, `workspace:*`, and
  lightweight CLI scripts.
- **Let Turborepo own dependency order and cache boundaries:** keep `^build` explicit and isolate
  app-level env vars from library inputs.
- **Keep bundling, library emission, testing, linting, and formatting on one Vite/Oxc foundation:**
  avoiding parallel `Bun.plugin` shims or `tsgo`-coupled linters keeps the whole monorepo smaller,
  clearer, and predictable.
