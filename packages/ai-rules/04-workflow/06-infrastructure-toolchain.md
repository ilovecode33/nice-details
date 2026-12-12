# Project infrastructure and toolchain

Scope: Repository-wide standard for building, testing, linting, formatting, and running every
workspace under `apps/*` and `packages/*`.

## 1. Standard toolchain

| Concern              | Tool                                    | Authoritative config / entry                            |
| -------------------- | --------------------------------------- | ------------------------------------------------------- |
| Package manager      | Bun (`devEngines.packageManager`)       | `package.json`, `bun.lock`                              |
| Monorepo task runner | Turborepo                               | `turbo.json`, `apps/*/turbo.json`                       |
| App bundler & dev    | Vite 8 + `@vitejs/plugin-react`         | `apps/*/vite.config.ts`, `apps/*/index.html`            |
| Library bundler      | tsdown (`@tsdown/css`)                  | `packages/*/tsdown.config.ts`, `scripts/tsdown-lib.mjs` |
| Worker CLI & bundler | cf CLI (delegates bundling to Wrangler) | `apps/okr-realtime/cloudflare.config.ts`                |
| Unit tests & cov     | Vitest (`@vitest/coverage-v8`, happy)   | `vitest.shared.mts`, `scripts/vitest-setup.ts`          |
| Code linter          | Oxlint (`--deny-warnings`)              | `.oxlintrc.json`                                        |
| Code formatter       | Oxfmt                                   | `.oxfmtrc.json`, `.prettierignore`                      |
| Markdown lint        | markdownlint-cli2                       | `.markdownlint-cli2.jsonc`                              |
| Typechecker          | TypeScript 7 (`tsc --noEmit`)           | `tsconfig.base.json`, `<ws>/tsconfig.json`              |
| E2E & visual tests   | Playwright (Chromium)                   | `e2e/playwright.config.ts` (`vite preview`)             |

## 2. Frontend apps (`apps/*` except Workers)

- Root `index.html` lives at `<app>/index.html` and loads `/src/main.tsx` (or `/src/index.ts`).
- `apps/*/vite.config.ts` sets `build: { outDir: "dist", assetsDir: "static", emptyOutDir: true }`
  so hashed bundles land under `/static/*` and match Cloudflare Pages `_headers`.
- Shared Vite plugins (`htmlTagsPlugin`, `markdownRawPlugin`, `copyFilesPlugin`) and dry-run
  versioning (`resolveAppVersion`) live in plain ESM helpers (`scripts/vite-plugins.mjs` and
  `scripts/resolve-app-version.mjs` with sibling `*.d.mts` declarations) so Vite's native config
  loader imports them with zero warnings.
- `apps/*/src/env.d.ts` starts with `/// <reference types="vite/client" />`.
- `PUBLIC_*` build-time variables are **not** exposed via `import.meta.env` by default — Vite only
  exposes `VITE_*`-prefixed vars — so every `PUBLIC_*` name read in app `src` must be mapped
  explicitly in `vite.config.ts` `define` (the ui-landing/okr-web pattern, e.g.
  `"import.meta.env.PUBLIC_POSTHOG_KEY": JSON.stringify(process.env.PUBLIC_POSTHOG_KEY)`). An
  unmapped name silently bakes as `undefined` at build time: cat-gallery's PostHog transport shipped
  dead this way despite the key being set in CI. `bun run check:rules` enforces the mapping
  (`vite-public-env-define`).
- Runtime imports always resolve through each dependency library's built `dist/` via `package.json`
  `exports`; do not add `paths` overrides in `apps/*/tsconfig.json` (except `apps/ui-landing`, whose
  API-reference generator parses `packages/ui/src/index.ts` via `tsconfig.json`, while Vite ignores
  `paths` and continues bundling from `dist/`).

## 3. Shared libraries (`packages/*`)

- Every publishable/shared library builds with `tsdown` via `defineLibConfig()` in
  [`scripts/tsdown-lib.mjs`](../../../scripts/tsdown-lib.mjs).
- Preserve `unbundle: true`, `fixedExtension: false`, `dts: { tsgo: false }`, and `clean: false`
  (rebuilding in place keeps dev watchers and concurrent builds safe).
- UI libraries (`@ilovecode33/ui`, `@ilovecode33/photo-wall`) enable CSS Module splitting
  (`css: { splitting: true, inject: true }`) so each component's CSS stays attached to component
  imports. `@ilovecode33/ui` also copies `src/styles.css` to `dist/styles.css`.
- Always pass `--no-clean` (`clean: false`) so a rebuild does not delete `dist/` out from under
  running Vite dev servers.

## 4. Testing, linting, and formatting

- Unit tests run with Vitest via `vitest run --config ../../vitest.shared.mts` (happy-dom, v8 lcov
  coverage, global DOM/IndexedDB setup in `scripts/vitest-setup.ts`, shared ambient types in
  `types/vitest.d.ts`). Keep coverage above
  [`coverage-baseline.json`](../../../coverage-baseline.json).
- Code lint runs repository-wide with `bun run lint:code` (`oxlint --deny-warnings .`). Both
  warnings and errors fail CI.
- Formatting uses `bun run format` (`oxfmt`) and `bun run check:md`
  (`oxfmt --check && markdownlint-cli2`).
- Every browser-facing frontend app (blog, ui-landing, okr-web, cat-gallery) runs the shared
  Lighthouse action (`.github/actions/lighthouse`, mobile emulation, non-blocking
  `continue-on-error`) on both its preview and production deploy workflows; the score summary is
  posted to the PR preview comment so performance regressions are visible at review time.
  `bun run check:rules` enforces coverage (`lighthouse-coverage`) — a frontend workflow that drops
  the step fails CI's rule check.
- Preview Lighthouse audits must run against representative content, not an empty gallery — an empty
  preview measures only the app shell and inflates scores by construction. The cat preview therefore
  seeds 3 mock photos (`apps/cat-gallery/scripts/seed-lighthouse-mock.mjs`, idempotent per preview
  slug) before auditing `/show`, and labels the posted summary as a mock gallery;
  `bun run check:rules` enforces the seed (`lighthouse-mock-seed`). Production deploys audit real
  content and need no seed.
- Never leave historical tools (Rsbuild, Rspack, Rslib, Rstest, `bun test`, `bun fmt`) in active
  scripts, configs, or live guides.

## 5. CI alignment

- Workflows that run Vite, Vitest, tsdown, Oxlint, or Oxfmt install both Bun
  (`oven-sh/setup-bun@v2`) and Node.js 24 (`actions/setup-node@v4`) so Node-shebang CLIs use an
  explicit, reproducible runtime across all jobs (`CI/verify`, `CI/e2e`, `release.yml`, and
  `preview-*` / `deploy-*`).

---

See also: [07 · Caching and remote cache](07-caching-and-remote-cache.md),
[`01-frontend-project.md`](../03-architecture/01-frontend-project.md),
[`03-library-packages.md`](../03-architecture/03-library-packages.md).
