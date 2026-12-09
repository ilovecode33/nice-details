---
"@ilovecode33/logger": minor
"@ilovecode33/telemetry": minor
"@ilovecode33/okr-web": patch
"@ilovecode33/ui-landing": patch
"@ilovecode33/blog": patch
---

Add `@ilovecode33/logger` (structured logger with plugin registry) and `@ilovecode33/telemetry`
(logger plugin with PostHog HTTP/beacon transport, sensitive-key redaction, persistent cookie-free
UV distinct IDs, SPA `$pageview` PV tracker, React 19 root error handlers, and
`local`/`staging`/`production` environment resolution that disables reporting locally), and wire
error monitoring + PV/UV tracking into `okr-web`, `ui-landing`, and `blog` with `staging` (PR
preview) and `production` deploy environment tags.
