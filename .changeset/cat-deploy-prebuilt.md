---
"@ilovecode33/cat-gallery": patch
"@ilovecode33/auth-gatekeeper": patch
---

Ship the turbo-built bundle instead of letting `cf deploy` rebuild it. Plain `cf deploy` re-runs the
Vite build at deploy time, discarding the turbo build step's output — and because the deploy steps
carried no build-time env, the shipped cat-gallery bundle was rebuilt without
`VITE_GALLERY_MANIFEST_URL`, which dead-code-eliminated the manifest source to a constant throw and
left `/show` permanently empty while `/admin` showed the same photos. App build scripts now take
`CF_BUILD_MODE` (default `production`; preview workflows build with `preview` + `PREVIEW_SLUG`,
declared in each app's `turbo.json` build `env` for correct caching), and every Vite `cf deploy`
step uses `--prebuilt` so exactly the turbo-built Build Output ships. The deploy-step env parity
from the earlier fix is kept as a fallback if a rebuild ever happens.
