---
date: 2026-12-01
---

# What Bun can do today

Bun started life as "a fast JavaScript runtime". In 1.4 it is a runtime, a package manager, a
bundler, a test runner, and a small CLI toolbox — all in one binary. This repository pins **Bun
1.4.4** in `devEngines`, uses a text `bun.lock`, and calls `bunx` from every script, but it only
scratches the surface. Here is what the tool can do now, and what we could still adopt.

## The runtime

Bun runs TypeScript and JSX directly (no loader, no build step) on JavaScriptCore, with a Node
compatibility layer (`node:fs`, `node:http`, `node:crypto`, `process`, `Buffer`, …) and a set of
built-in APIs that usually need a package:

- **Files and processes**: `Bun.file` / `Bun.write`, `Bun.$` for a portable shell, `Bun.spawn`,
  `Bun.which`, `Bun.Glob`, `Bun.sleep`, automatic `.env` loading through `Bun.env`.
- **Servers**: `Bun.serve` with a `routes` table (path params, method matching), HTML imports with
  hot reloading, WebSockets, and `Bun.FileSystemRouter` for file-based routes.
- **Data**: a Postgres client via `Bun.SQL` (MySQL in recent releases), in-process SQLite through
  `bun:sqlite`, `Bun.redis`, and `Bun.s3` for object storage.
- **Crypto and encoding**: `Bun.password` (argon2id/bcrypt), `Bun.CryptoHasher`, `Bun.hash`,
  `Bun.gzipSync`, `Bun.zstdCompressSync`.
- **Formats**: parse TOML, YAML, JSON5, JSONC, and JSONL with `Bun.TOML`, `Bun.YAML`, `Bun.JSON5`,
  `Bun.JSONC`, `Bun.JSONL`; compare versions with `Bun.semver`; render Markdown with `Bun.markdown`;
  read and write tar/zip with `Bun.Archive`.
- **Platform plumbing**: `Bun.cron` for scheduled jobs, `Bun.dns`, `Bun.CookieMap` / `Bun.CSRF`,
  `Bun.Transpiler`, `bun:ffi`, and `bun build --compile` for standalone executables with embedded
  assets.

## The toolchain

The CLI is where Bun has grown fastest:

- **Install**: text lockfile, workspaces, catalogs (`bun install --catalog`), isolated or hoisted
  linker, `trustedDependencies`, `--frozen-lockfile`, `--production`.
- **Package work**: `bunx` for one-off binaries, `bun pm`, `bun patch`, `bun audit`, `bun outdated`,
  `bun dedupe`, `bun prune`, `bun info`, `bun why`, `bun publish`.
- **Scripts**: `bun run --filter`, `--parallel`, `--sequential`, `--watch`, `--hot`, `--no-orphans`.
- **Tests**: `bun test` with snapshots (`-u`), coverage (`--coverage`, `lcov`), a JUnit reporter,
  retries, `--changed` to run only affected files, and `--parallel` / `--isolate` for file-level
  parallelism.
- **Type checks**: `bun check` reads the nearest `tsconfig.json`, follows project references like
  `tsc -b`, and reports the same errors as `tsc` using every CPU core.
- **Formatting**: `bun fmt` formats JavaScript, TypeScript, CSS, HTML, JSON, YAML, and Markdown,
  with `--check`, `--staged`, and `--changed`.
- **Bundling**: `bun build` targets `browser`, `node`, or `bun`, accepts CSS and HTML entrypoints,
  splits chunks, and supports plugins.
- **Shell life**: `bun repl`, `bun exec`, `bun init`, `bun create`, `bun upgrade`.

## What this repository already uses

Bun is our package manager and script runner: `bun install`, `bunx turbo run …`, `workspace:*`
dependencies, and the text lockfile. Everything else is delegated to other tools, and that gap is
where the interesting trade-offs live.

## What we could adopt, and what it would cost

| Bun feature                  | Today                                                         | Trade-off                                                                                                                                                    |
| ---------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `bun audit` / `bun outdated` | Nothing; dependency risk is checked by hand                   | Cheap to add to CI, no cache or build coupling. The clearest win.                                                                                            |
| `bun check`                  | `tsc --noEmit` per workspace                                  | Much faster and project-reference aware, but declaration builds still run through Rslib, so it would complement `tsc`, not replace the pipeline yet.         |
| `bun fmt`                    | Prettier for Markdown only                                    | Could format TS, CSS, JSON, YAML, and Markdown in one pass, but it would reformat the whole repo and needs a decision on `markdownlint`.                     |
| `bun test`                   | Rstest (Rspack transforms, CSS Modules, happy-dom, snapshots) | Not a drop-in: component tests rely on the bundler's CSS Modules and React transform. Plain unit suites could migrate, splitting the test story in two.      |
| `Bun.build`                  | Rsbuild / Rspack                                              | Rsbuild brings React refresh, CSS Modules, HTML templates, and the Cloudflare deploy setup. Moving to Bun's bundler would mean rebuilding that plugin chain. |
| `Bun.serve`                  | Cloudflare Pages and Workers (plus a Durable Object)          | Our "server" is an edge worker with durable storage, not a long-lived process; Rsbuild already serves local dev.                                             |
| `bun:sqlite` / `Bun.SQL`     | IndexedDB in the browser, Durable Object storage for sync     | The app is local-first: there is no server database to swap.                                                                                                 |
| `Bun.Archive`                | A hand-written store-only zip for backups                     | Tempting, but the backup runs in the browser; Bun's zip API is runtime-side.                                                                                 |
| `Bun.markdown`               | `@ilovecode33/md-render` (marked)                             | Bun's renderer is Bun-only; the library is used in tests and the browser, so portability wins.                                                               |
| `bun build --compile`        | `bunx turbo …` in CI                                          | Worth it for a shipped CLI, needless when CI already has Bun installed.                                                                                      |
| `bun --hot`                  | Rsbuild HMR                                                   | React HMR is more precise than process reloads.                                                                                                              |
| `bun run --filter`           | Turbo                                                         | Turbo caches task outputs and understands the dependency graph; Bun's filter runs scripts without that graph.                                                |

## Where Bun fits best here

Three steps are low risk and high value: add `bun audit` and `bun outdated` to the CI workflow, run
`bun check` as a fast pre-commit signal while keeping `tsc` in CI, and evaluate `bun fmt` for JSON,
CSS, and Markdown before deciding whether Prettier stays for documentation. Everything else —
bundling, serving, persistence, testing — is a deliberate choice in this repo, and Bun's own tools
would only pay off after moving the surrounding conventions with them.

Bun 1.4 is no longer "just a faster Node". It is a complete toolbox, and the useful question is no
longer _what can it do_, but _which parts belong in this repository_.
