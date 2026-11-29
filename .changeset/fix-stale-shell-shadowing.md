---
"@ilovecode33/app-updates": patch
"@ilovecode33/okr-web": patch
---

Fix installed apps staying on an old build — including iOS Home Screen apps that kept offering an
update they could never apply. The shared worker read caches through `caches.match()`, which walks
every cache on the origin in creation order, so the shell left behind by a previous worker (the old
`okr-web-v2` / `okr-web-v3` cache names) shadowed the freshly written copy forever, even after the
new worker had taken over. All reads now go through the worker's own cache handle, so a cold open
after the upgrade serves the new build and an in-app update lands on the first click.

`okr-web` also serves `/sw.js` with `Cache-Control: no-store` and `CDN-Cache-Control: no-store` so
no edge or browser cache can answer a worker update check with an old script.
