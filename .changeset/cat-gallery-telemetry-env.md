---
"@ilovecode33/cat-gallery": patch
---

Fix the frontend telemetry pipeline silently shipping without its PostHog key: map the `PUBLIC_*`
env vars the app reads (`PUBLIC_APP_ENV`, `PUBLIC_PR_NUMBER`, `PUBLIC_POSTHOG_KEY`,
`PUBLIC_POSTHOG_HOST`) in `vite.config.ts` `define`, matching ui-landing/okr-web. Vite does not
expose `PUBLIC_*` vars via `import.meta.env` by default, so the deployed bundle previously baked
them as undefined and the PostHog transport no-opped despite the vars being set in CI. Also adds a
`vite-public-env-define` check to `check:rules` so any app reading an unmapped `PUBLIC_*` var fails.
