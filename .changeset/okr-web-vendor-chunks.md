---
"@ilovecode33/okr-web": patch
---

Split long-lived dependencies into their own content-hashed chunks (`lib-zod`, `lib-ui`,
`lib-domain`, `lib-icons`; `lib-react` was already split), so an update re-downloads only the app
chunk (~33 kB gz) instead of the whole eager bundle (~52 kB gz). First load grows by ~5 kB gz
because of the extra chunk boundaries, and unchanged vendor chunks stay in the service-worker cache
across releases.
