---
"@ilovecode33/auth-passkey": patch
"@ilovecode33/auth-gatekeeper": patch
"@ilovecode33/cat-gallery": patch
---

Add a unified passkey auth gatekeeper: a new `@ilovecode33/auth-passkey` library (WebAuthn
ceremonies over `@simplewebauthn/server` with a D1 credential/challenge store), a new
`apps/auth-gatekeeper` portal Worker that owns passkey registration and login and hands apps a
one-time code (per-environment app registry injected at deploy time), and cat-gallery integration —
`/auth/callback` exchanges portal codes for HttpOnly session cookies, the admin gate links to the
portal passkey sign-in, and the ADMIN_TOKEN becomes a script/recovery path exchanged for a cookie
instead of being kept in browser storage. The bulk script and Bearer API auth are unchanged.
