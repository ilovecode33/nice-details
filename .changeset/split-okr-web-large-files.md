---
"@ilovecode33/okr-web": patch
---

Split the three largest `okr-web` files per the minimum-granularity rule: `SettingsView` (375 lines)
now delegates its home subpage to a new `SettingsHome` component (including the update-status
formatter), `App`'s thirteen action handlers moved verbatim into a `useAppHandlers` hook, and the
store's query-key/payload/prefetch helpers moved to `okrStoreCache`. Behaviour unchanged.
