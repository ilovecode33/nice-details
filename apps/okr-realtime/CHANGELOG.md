# @ilovecode33/okr-realtime

## 0.1.9

### Patch Changes

- 8e12342: Fix the OKR realtime production deploy, which has been failing since before the
  Cloudflare-token unification: `deploy-okr-realtime.yml` never built the worker's workspace
  dependencies, so wrangler bundling could not resolve `@ilovecode33/okr-shared/protocol` (its
  export points at the tsdown-built `dist/`). The workflow now runs
  `turbo run build --filter=@ilovecode33/okr-realtime...` before deploying, mirroring
  `deploy-blog-api`.

## 0.1.8

### Patch Changes

- cc66ed5: Unify Cloudflare deploys on a single API token: the Worker workflows (`deploy-blog-api`,
  `deploy-okr-realtime`, `deploy-cat-gallery`) now use the `CLOUDFLARE_API_TOKEN` repository secret
  instead of a separate `CLOUDFLARE_WORKERS_API_TOKEN`, matching the Pages workflows. The token
  carries the union of scopes (Pages, Workers Scripts, Durable Objects, D1, and R2 edit); the old
  secret can be deleted once this lands.

## 0.1.7

### Patch Changes

- Updated dependencies [9578299]
  - @ilovecode33/okr-shared@1.5.1

## 0.1.6

### Patch Changes

- Updated dependencies [49009eb]
- Updated dependencies [4f56481]
  - @ilovecode33/okr-shared@1.5.0

## 0.1.5

### Patch Changes

- Updated dependencies [4abdf69]
  - @ilovecode33/okr-shared@1.4.0

## 0.1.4

### Patch Changes

- Updated dependencies [2dba065]
  - @ilovecode33/okr-shared@1.3.0

## 0.1.3

### Patch Changes

- ec96f65: Extract reusable PWA, browser-export, schema/state-machine layers, and views from
  `okr-web`:

  - Move `pwa`, `useInstallPrompt`, `runWhenIdle`, and `buildInfo` helpers into
    `@ilovecode33/app-updates`.
  - Extract zero-dependency `createZip` and `downloadBlob` utilities into
    `@ilovecode33/browser-export`.
  - Share zero-dependency WebSocket room types and bounds via `@ilovecode33/okr-shared/protocol` for
    both `@ilovecode33/okr-realtime` and browser clients.
  - Centralize sync/storage schemas, onboarding validation, and the
    `@ilovecode33/state-machine`-backed `okrStoreMachine/` folder in `@ilovecode33/okr-shared`, and
    split `merge` into focused files under `src/merge/`.
  - Organize `apps/okr-web` adapters into minimal modules under `src/storage/` and
    `src/sync/realtime/`, split `i18n/`, add `useOkrStore`, and extract `DashboardView`, `OkrsView`,
    and `SettingsView` with colocated CSS Modules and specs.

- Updated dependencies [ec96f65]
  - @ilovecode33/okr-shared@1.2.0

## 0.1.2

### Patch Changes

- 415a58c: Migrate workspace tooling to Vite 8, tsdown, Vitest, Oxlint, and Oxfmt, scope Turborepo
  cache env/inputs per app, and document infrastructure and caching standards in
  `packages/ai-rules`.

## 0.1.1

### Patch Changes

- 450e723: Format every workspace with `bun fmt` instead of Prettier: `bunfig.toml` holds the
  formatter settings (100 columns, wrapped prose), `.prettierignore` lists generated files,
  `bun run format` / `check:format` replace `format:md`, and `check:md` runs the format check plus
  markdownlint. No runtime behavior changes; each workspace is bumped because its sources were
  reformatted.
