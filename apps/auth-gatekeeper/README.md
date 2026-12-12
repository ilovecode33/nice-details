# Auth Gatekeeper Portal

The unified login portal for `@ilovecode33/*` apps. Passkey credentials are registered and verified
**here** (bound to this portal's origin); client apps never handle WebAuthn. The ceremony logic
lives in [`@ilovecode33/auth-passkey`](../../packages/auth-passkey/README.md); this Worker is the
deployable portal front door plus the one-time-code handoff. The login page itself is a small Vite +
React SPA built with `@ilovecode33/ui` (`src/App.tsx`; the Worker serves it from its assets binding
and handles `/api/*` itself) — no hand-written HTML.

## How an app integrates (3 steps)

1. **Link out, don't gate locally.** When the app has no session, send the browser to
   `/login?app=<app-id>&return_to=<relative-path>` (for example the gallery's `/admin` page links
   here with its passkey button).
2. **Receive the callback.** Implement `GET /auth/callback?code=…&return_to=…`: exchange the code
   server-to-server via this Worker's `exchangeCode` service-binding RPC
   (`{appId, code, clientSecret}` — public-URL fetch between Workers is blocked by Cloudflare's loop
   protection), then mint your own session cookie and redirect to the validated relative
   `return_to`.
3. **Register the app.** The deployment injects `AUTH_APPS_JSON` (see `cloudflare.config.ts`): each
   entry pins the app's origin for this environment and names the env var holding its exchange
   secret. Pairings are per-environment (production portal ↔ production app, local portal ↔ local
   app) — nothing is hardcoded in source.

The portal issues codes only for registered apps, validates `return_to` as a same-origin relative
path, stores only SHA-256 hashes of codes, and spends each code atomically (2-minute TTL, single
use). Scripts keep using direct Bearer tokens against each app's own API — the portal is for browser
humans.

## Flow division (by first principles)

Each page has exactly one job; necessary information stays with the flow that needs it:

| Flow               | Entry                        | Purpose                                        | Shows                                                              | Never shows                  |
| ------------------ | ---------------------------- | ---------------------------------------------- | ------------------------------------------------------------------ | ---------------------------- |
| Handoff (redirect) | `/login?app=…&return_to=…`   | Authenticate, then return to the app           | Sign-in methods; "Continue" when already signed in                 | Enrollment, credential lists |
| Management         | `/manage` (or bare `/login`) | Enroll/revoke passkeys for the portal identity | Sign-in (to establish a session), enrollment form, credential list | App redirects                |
| Exchange           | server-to-server             | Spend a one-time code for a client app         | —                                                                  | —                            |
| Script access      | app API directly             | Automation with Bearer tokens                  | —                                                                  | —                            |

## Sign-in and enrollment

- **Passkey (primary):** usernameless/discoverable credentials with user verification required;
  conditional autofill on the login page plus an explicit button. Synced passkeys (iCloud/Google)
  follow the user across devices.
- **Recovery token (bootstrap/fallback):** the `AUTH_ADMIN_TOKEN` Worker secret. It signs in to the
  portal, enables passkey enrollment/revocation, and can also complete an app handoff directly.
  Fail-closed when unset.
- **Enrollment:** after recovery-token sign-in, the portal shows the passkey management panel (add
  with a label, revoke per credential). Supported browsers only; registration requires a real
  authenticator/platform passkey.
- **Sign out:** both signed-in states (the handoff "Continue" card and the management panel) offer
  an active **Sign out** button backed by `POST /api/auth/logout`, which revokes the portal session
  row and clears the portal cookie. Portal sign-out deliberately does **not** end sessions already
  handed to apps — those are separate cookies on the apps' own origins and end via each app's own
  sign-out (or expiry). Use portal sign-out to force a fresh passkey prompt on the next handoff.

Moving the portal to a custom domain changes its RP ID, so enrolled passkeys must be re-registered
there (the recovery token bootstraps again).

## OAuth authorization server (for MCP resource servers)

The portal Worker is also the OAuth 2.0 authorization server for MCP resource servers
(`@cloudflare/workers-oauth-provider`, split role: this Worker issues tokens, each resource server
validates them over a service binding via the `validateToken` RPC exposed by the same
`AuthGatekeeper` entrypoint). Passkey sign-in stays the only identity step; scopes and audiences are
opaque strings this server merely records — each resource defines its own catalogue.

- **Endpoints** (under the issuer origin): `/.well-known/oauth-authorization-server` (RFC 8414),
  `/oauth/token` (code exchange, refresh rotation, RFC 7009 revocation), `/oauth/register` (RFC 7591
  DCR; Client ID Metadata Documents also accepted), and `/authorize` — ours: it requires the portal
  session (unauthenticated browsers go through the SPA login and return here), then renders the
  library-safe consent page (`beginConsent`/`approveConsent`, browser-bound handle) and completes
  authorization with the single portal identity. Grants default-revoke earlier grants for the same
  user+client+resource (the library default), so re-authorizing replaces old tokens.
- **Lifetimes:** access tokens 1 hour; refresh tokens 1 year (absolute, rotating — reuse of a
  rotated refresh token revokes the grant); authorization codes are single-use. State lives in the
  `OAUTH_KV` KV namespace (hashes only; props encrypted per token).
- **Issuer/resource pairing:** resources are fixed per issuer origin by derivation
  (`auth.ilovecode33.fyi` ↔ `cat.ilovecode33.fyi/mcp`; workers.dev sibling swap `auth-gatekeeper-*`
  ↔ `cat-gallery-*`; localhost `3204` ↔ `3203`). One issuer can serve further resources by extending
  the registry per resource.
- **Management:** the dedicated **Authorized apps** page (`/apps`, linked from `/manage`) lists the
  owner's grants (client, scope, dates) and revokes them (portal-session-only APIs under
  `/api/oauth/grants`, backed by the library's `listUserGrants`/`revokeGrant`).
- **Remembered consent (optional):** set the `AUTH_PORTAL_CONSENT_SECRET` repository secret (≥32
  chars; deployed as the `CONSENT_SECRET` Worker secret) to let approvals be remembered in a signed
  browser cookie (1 year). The deploy workflows fall back to an ephemeral per-deploy value when
  unset (deploys never block; remembered approvals then reset each deploy).

## Deploy

Production deploys run from `.github/workflows/deploy-auth-gatekeeper.yml` (push to `main` / manual
dispatch): the registry lives literally in each environment's wrangler config `[vars]`, and it syncs
`AUTH_ADMIN_TOKEN` / `APP_SECRET_CAT_GALLERY` from the `AUTH_PORTAL_ADMIN_TOKEN` /
`AUTH_PORTAL_CLIENT_SECRET_CAT_GALLERY` repository secrets when set. D1 is provisioned by the first
deploy, then migrations apply `--remote`.

Local development (with cat-gallery):

```sh
bunx cf d1 migrations apply <database-id from cloudflare.config.ts> --local --dir migrations
# .dev.vars: AUTH_ADMIN_TOKEN=..., APP_SECRET_CAT_GALLERY=...
bunx cf dev   # Worker API + built SPA via the Cloudflare Vite plugin on http://localhost:3204/login
```
