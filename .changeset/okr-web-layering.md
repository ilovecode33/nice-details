---
"@ilovecode33/app-updates": minor
"@ilovecode33/browser-export": minor
"@ilovecode33/okr-shared": minor
"@ilovecode33/okr-realtime": patch
"@ilovecode33/okr-web": patch
---

Extract reusable PWA, browser-export, schema/state-machine layers, and views from `okr-web`:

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
