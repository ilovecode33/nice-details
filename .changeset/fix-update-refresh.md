---
"@ilovecode33/okr-web": patch
---

Fix applying an available update needing two refreshes. **Update now** now navigates to
`/?__refresh=<timestamp>` instead of prefetching the shell and reloading: the service worker answers
that navigation with network markup and rewrites its cached shell only before the response settles,
so the first click shows the new version while an offline update still falls back to the last good
copy. The marker is removed from the address bar on boot without dropping other parameters or the
sync-room hash.
