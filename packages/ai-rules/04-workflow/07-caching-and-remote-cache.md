# Caching and Turborepo remote cache

Scope: All Turborepo task caching (`turbo.json`, `apps/*/turbo.json`), GitHub Actions cache fallback
(`.github/actions/turbo-cache`), and HTTP asset caching (`apps/*/public/_headers`).

## 1. Two-level Turborepo architecture

- **Remote Cache is primary on CI.** Set `TURBO_TOKEN` + `TURBO_TEAM` (Vercel Remote Cache) or
  `TURBO_API` (self-hosted, optional `TURBO_REMOTE_CACHE_SIGNATURE_KEY`) in repository settings.
  Every workflow forwards these variables from its top-level `env:` block — never configure remote
  cache inside only a single workflow.
- **GitHub Actions file cache is the fallback.** Every workflow invokes
  [`./.github/actions/turbo-cache`](../../../.github/actions/turbo-cache/action.yml) with a
  job-specific `scope` and `remote: ${{ env.TURBO_TOKEN != '' }}`. When `remote` is `"true"`,
  `.turbo/cache` file caching is skipped so both cache layers never disagree; Bun's install cache
  (`~/.bun/install/cache`, keyed by `bun.lock`) always stays active.

## 2. Root vs package-level cache scope (strict isolation)

Never place app-specific environment variables or app-specific file inputs on root `turbo.json`
tasks. Doing so invalidates every shared package under `packages/*` and every unrelated app whenever
one app's preview PR metadata or env var changes.

- **Root [`turbo.json`](../../../turbo.json)** declares only truly cross-workspace configuration:
  - `build`: `dependsOn: ["^build"]`, `outputs: ["dist/**"]`, shared `inputs` (`$TURBO_DEFAULT$`
    excluding `src/**/*.spec.*`, `src/**/*.test.*`, `src/**/__snapshots__/**`, `README.md`, and
    `CHANGELOG.md` so test/doc edits never invalidate builds, plus `tsconfig.base.json`,
    `scripts/tsdown-lib.mjs`, `scripts/vite-plugins.*`). **No `env` keys on root `build`.**
  - `typecheck`: `dependsOn: ["^build"]`, `outputs: []`, shared `inputs` (`$TURBO_DEFAULT$`,
    `tsconfig.base.json`, `types/vitest.d.ts`).
  - `test`: `dependsOn: ["^build"]`, `outputs: ["coverage/**"]`, shared `inputs` (`$TURBO_DEFAULT$`,
    `vitest.shared.mts`, `types/vitest.d.ts`, `scripts/vitest-setup.ts`,
    `scripts/vitest-setup-node.ts`).
  - `dev` (`persistent: true`) and `clean` keep `"cache": false`.
- **Package-level `turbo.json`** (`"extends": ["//"]`) isolates app-specific cache boundaries:
  - [`apps/blog/turbo.json`](../../../apps/blog/turbo.json): declares
    `env: ["PUBLIC_PR_NUMBER", "PUBLIC_APP_VERSION", "PUBLIC_BLOG_API_URL"]` plus
    `resolve-app-version.*` and `$TURBO_ROOT$/.changeset/*.md` inputs.
  - [`apps/okr-web/turbo.json`](../../../apps/okr-web/turbo.json): declares
    `env: ["PUBLIC_SYNC_URL", "PUBLIC_APP_VERSION"]` plus `resolve-app-version.*` and
    `$TURBO_ROOT$/.changeset/*.md` inputs.
  - [`apps/ui-landing/turbo.json`](../../../apps/ui-landing/turbo.json): defines a cached `generate`
    task (`outputs: ["src/generated-library-reference.ts"]`) shared by both `build` and `typecheck`
    via `dependsOn: ["^build", "generate"]` so reference generation runs once per change.
  - Note: in Turborepo package configs, declaring `inputs` replaces the task's `inputs` array for
    that package — always copy the required root entries into the package override.

## 3. Verification and maintenance rules

- **Verify cache isolation after changing `turbo.json` or build env vars:** Inspect
  `bunx turbo run build --dry=json` while varying `PUBLIC_PR_NUMBER` and `PUBLIC_SYNC_URL`. Changing
  `PUBLIC_PR_NUMBER` must alter **only** `@ilovecode33/blog#build`; changing `PUBLIC_SYNC_URL` must
  alter **only** `@ilovecode33/okr-web#build`. Upstream packages (`ui`, `ui-tokens`, `persistence`,
  etc.) must keep identical hashes.
- **Keep pass-through test arguments distinct:** `turbo run test` and `turbo run test -- --coverage`
  hash CLI flags separately so non-coverage runs never replay into `test:coverage:collect`.
- **Keep `.turbo/cache` fallback keys complete:** `.github/actions/turbo-cache/action.yml` hashes
  `'bun.lock', 'turbo.json', 'apps/*/turbo.json'` so edits to package-level cache rules invalidate
  stale CI fallback entries immediately.
- **Accurate `outputs`:** Every cached build/test task must declare exact `outputs` (`dist/**`,
  `coverage/**`); otherwise a cache hit replays logs without restoring artifacts.
- **CI tool caches & affected gating:** E2E runs in parallel per app (`ui` / `okr`) using
  [`scripts/is-affected.mjs`](../../../scripts/is-affected.mjs) and caches Playwright's Chromium
  headless shell via
  [`./.github/actions/playwright-chromium`](../../../.github/actions/playwright-chromium/action.yml);
  preview workflows skip untouched apps while keeping all required status check names green, and
  [`./.github/actions/lighthouse`](../../../.github/actions/lighthouse/action.yml) caches the
  Lighthouse CLI installation.

## 4. Browser / CDN HTTP caching contract

- Vite apps emit hashed JS/CSS bundles under `dist/static/` (`build.assetsDir: "static"`).
- Cloudflare Pages `apps/*/public/_headers` grants
  `Cache-Control: public, max-age=31536000, immutable` to `/static/*` and leaves `index.html` and
  `sw.js` out so HTML/SW updates activate immediately.

---

See also: [06 · Infrastructure toolchain](06-infrastructure-toolchain.md),
[03 · Deployment workflows](03-deployment.md), [`README.md`](../../../README.md).
