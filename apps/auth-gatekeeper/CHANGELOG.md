# @ilovecode33/auth-gatekeeper

## 0.1.1

### Patch Changes

- fa65789: Add a unified passkey auth gatekeeper: a new `@ilovecode33/auth-passkey` library
  (WebAuthn ceremonies over `@simplewebauthn/server` with a D1 credential/challenge store), a new
  `apps/auth-gatekeeper` portal Worker that owns passkey registration and login and hands apps a
  one-time code (per-environment app registry injected at deploy time), and cat-gallery integration
  — `/auth/callback` exchanges portal codes for HttpOnly session cookies, the admin gate links to
  the portal passkey sign-in, and the ADMIN_TOKEN becomes a script/recovery path exchanged for a
  cookie instead of being kept in browser storage. The bulk script and Bearer API auth are
  unchanged.
- d580f37: Ship the turbo-built bundle instead of letting `cf deploy` rebuild it. Plain `cf deploy`
  re-runs the Vite build at deploy time, discarding the turbo build step's output — and because the
  deploy steps carried no build-time env, the shipped cat-gallery bundle was rebuilt without
  `VITE_GALLERY_MANIFEST_URL`, which dead-code-eliminated the manifest source to a constant throw
  and left `/show` permanently empty while `/admin` showed the same photos. App build scripts now
  take `CF_BUILD_MODE` (default `production`; preview workflows build with `preview` +
  `PREVIEW_SLUG`, declared in each app's `turbo.json` build `env` for correct caching), and every
  Vite `cf deploy` step uses `--prebuilt` so exactly the turbo-built Build Output ships. The
  deploy-step env parity from the earlier fix is kept as a fallback if a rebuild ever happens.
- Updated dependencies [fa65789]
  - @ilovecode33/auth-passkey@0.1.1
