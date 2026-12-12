# @ilovecode33/auth-gatekeeper

## 0.1.3

### Patch Changes

- 76ace31: Cat admin photo/trash lists now use stale-while-revalidate: a per-tab cache renders
  instantly on revisit while the list revalidates in the background (no clearing, no empty-state
  flash on tab switches or reloads), first visits show skeleton cards, and thumbnails show a
  Skeleton placeholder that fades in on load (photos without a thumb variant show a placeholder
  graphic instead of a blank box; motion respects `prefers-reduced-motion`).

  The gatekeeper portal's OAuth grant management moves to its own **Authorized apps** page at
  `/apps` (separate from passkey management on `/manage`, with nav between the two and Sign out on
  both), so MCP authorization management stands alone from passkey administration.

- d76ceb2: Add temporary API keys, an OAuth authorization server, and a remote MCP endpoint for
  agent-driven photo management.

  Cat-gallery: `/admin` can mint scoped, expiring `cgk_` keys (upload / manage, up to 1 year; only
  SHA-256 hashes stored) and revoke them; ephemeral keys can never purge photos or manage other
  keys. `POST /mcp` is a stateless Streamable-HTTP MCP endpoint served with the official SDK
  transport (`agents` `createMcpHandler` + `@modelcontextprotocol/server`) exposing `upload_photo`,
  `list_photos`, `update_photo`, `trash_photo`, `restore_photo`, and settings tools over the
  existing admin catalog — no purge tool by design. `upload_photo` takes one client-compressed WebP
  artifact under shared admission rules (≤ 2 MiB decoded, width ≤ 2400px, ≤ 8.64 MP; no minimum
  size), and a standalone compressor CLI (`scripts/compress-upload.mjs`) produces admission-passing
  payloads locally with source admission (≤ 32 MiB / ≤ 64 MP checked before decode). Manual `cgk_`
  keys, the primary `ADMIN_TOKEN`, and browser sessions keep working on `/mcp` exactly as before.

  Auth-gatekeeper: the portal Worker is now also the OAuth 2.0 authorization server for MCP resource
  servers (`@cloudflare/workers-oauth-provider` split role): RFC 8414/9728 discovery, RFC 7591
  dynamic client registration (plus Client ID Metadata Documents), a passkey-session-backed consent
  page at `/authorize`, authorization-code + PKCE, rotating refresh tokens (1-hour access, 1-year
  refresh, reuse detection), and RFC 7009 revocation, with state in KV and token validation exposed
  to resource servers over the existing service binding (`validateToken` RPC). MCP clients therefore
  authorize in-browser and save tokens automatically instead of copying keys. The portal gains an
  active Sign out button (wired to its existing `POST /api/auth/logout`) and an **Authorized apps**
  management section listing and revoking OAuth grants.

- 333bf28: Move MCP API-key management on its own view (`/admin/mcp`, switched in place via a
  Segmented control with no page navigation) instead of a card among photo management, and stop the
  photo/trash lists from reloading on every tab switch: the per-tab SWR cache now has a 30-second
  freshness window (revisits within it make no request) and visited tabs stay mounted keep-alive
  style, so images are never re-fetched on switch. The gatekeeper portal's Passkeys / Authorized
  apps switcher likewise becomes an in-page Segmented control (URL kept in sync via `replaceState`)
  instead of link navigation.

## 0.1.2

### Patch Changes

- aef6e1b: Add the design-system `Link` component: theme-accent styling from tokens, 2px accent
  focus ring, optional leading icon, and `external` mode (new tab + `rel="noopener noreferrer"` +
  suffix arrow icon + screen-reader suffix). Wired into the landing component gallery (Navigation
  group, live example) and migrated every raw `<a>` in UI-based apps to it (auth-gatekeeper,
  cat-gallery, dev-dashboard, image-gallery). Every web app that lacked one now ships
  `favicon.svg` + `favicon.ico` in `public/`, linked from `index.html` (blog, cat-gallery,
  dev-dashboard, editor, image-gallery, ui-landing). The frontend conventions now require both,
  enforced by `check:rules` (`raw-anchor`, `favicon-missing` in the workspace-conventions
  checkpoint).
- Updated dependencies [aef6e1b]
  - @ilovecode33/ui@0.17.0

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
