---
"@ilovecode33/app-updates": minor
"@ilovecode33/ui-types": minor
"@ilovecode33/ui": minor
"@ilovecode33/ui-landing": minor
"@ilovecode33/okr-web": minor
"@ilovecode33/ai-rules": patch
---

Add lazy-loading and idle-preload helpers (`lazyWithPreload`, `scheduleIdlePreload`,
`useIdlePreload`, `useViewportReveal`, `shouldDeferIdlePreload`) to `@ilovecode33/app-updates` and
adopt them in `ui-landing` and `okr-web`.

Add themed `Calendar` and `DatePicker` components (desktop anchored popover and mobile bottom
`Sheet`), replace all native date inputs in `okr-web`, upgrade `NumberField` to `-` / input / `+`
stepper controls, align `Checkbox` with the frosted accent recipe, move `Toast` to the top/top-right
viewport edge, tighten compact `Button`, support multi-error lists in `FormField`, highlight the
entire `SearchBar` on focus, fix `AlertDialog` destructive button emphasis, add clear disabled
styling on `Segmented`, and standardize dropdown/navigation icons on `lucide-react`.

Optimize local and CI execution with narrower Turbo `build` inputs, a cached parallel `generate`
task for `ui-landing`, pure-Node Vitest environments for non-DOM workspaces, scoped Playwright E2E,
cached Playwright Chromium and Lighthouse CLIs, and affected-app gating for E2E and preview
workflows (`07-caching-and-remote-cache.md`).
