# Deployment workflows

Scope: every production deploy workflow in `.github/workflows/` (currently `deploy-okr-web`,
`deploy-blog` and `deploy-okr-realtime`) and the release workflow.

## Why

Waiting for `release.yml` to open, validate, and merge a `chore: version packages` PR before
deploying adds a second full CI cycle to every release. Instead, web apps compute their upcoming
Changesets version at build time via a non-mutating dry-run (`changeset status --output`), so
content and its final version number deploy together immediately on merge to `main`.

## Rules

- **Web app builds resolve their upcoming release version via dry-run.**
  [`scripts/resolve-app-version.ts`](../../../scripts/resolve-app-version.ts) reads
  `PUBLIC_APP_VERSION` if set, otherwise computes `newVersion` from pending `.changeset/*.md` files
  via `changeset status --output` (falling back to `package.json` when no changeset applies).
  `turbo.json` includes `.changeset/*.md` in `globalDependencies` so cached builds never keep a
  stale version.
- **Production deploy workflows run immediately on `push` to `main`.** They do not wait for or get
  dispatched by `release.yml`. Because `release.yml` merges `chore: version packages` using
  `GITHUB_TOKEN`, that version commit does not trigger a duplicate deploy.
- Every deploy workflow declares its own `concurrency` group (`deploy-<name>`) with
  `cancel-in-progress: false`, so an older run can never finish after a newer one and overwrite it.
- Pull request preview workflows use [`lighthouse`](../../../.github/actions/lighthouse/action.yml)
  and [`preview-comment`](../../../.github/actions/preview-comment/action.yml) so each PR comment
  names both the workspace package and Cloudflare Pages project alongside mobile Lighthouse scores,
  and production static deploys run the same Lighthouse audit.
- Every deploy workflow keeps `workflow_dispatch` so an operator can deploy by hand at any time.

## Checklist for a new deploy workflow

```md
- [ ] Web apps embedding `PUBLIC_APP_VERSION` use `scripts/resolve-app-version.ts` (via
      `resolveVersion` in `bun.app.ts`)
- [ ] Has `workflow_dispatch` and its own non-cancelling `concurrency` group
- [ ] Documented in the app's `DEPLOYMENT.md` and in `RELEASING.md` if the rule changes
```
