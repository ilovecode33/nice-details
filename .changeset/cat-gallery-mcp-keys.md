---
"@ilovecode33/cat-gallery": patch
"@ilovecode33/auth-gatekeeper": patch
---

Add temporary API keys, an OAuth authorization server, and a remote MCP endpoint for agent-driven
photo management. `/admin` can now mint scoped, expiring `cgk_` keys (upload / manage, up to 1 year;
only SHA-256 hashes stored in the new `admin_api_keys` table) and revoke them; ephemeral keys can
never purge photos or manage other keys. `POST /mcp` is a stateless Streamable-HTTP MCP endpoint
(OAuth access token, Bearer key, or `ADMIN_TOKEN`) exposing `upload_photo`, `list_photos`,
`update_photo`, `trash_photo`, `restore_photo`, and settings tools over the existing admin catalog —
no purge tool by design. `upload_photo` takes one client-compressed WebP artifact under shared
admission rules (≤ 2 MiB decoded, width ≤ 2400px, ≤ 8.64 MP; no minimum size), and a new standalone
compressor CLI (`scripts/compress-upload.mjs`) produces admission-passing payloads locally with
source admission (≤ 32 MiB / ≤ 64 MP checked before decode).

The Worker is also an OAuth 2.0 authorization server for `/mcp` (RFC 8414/9728 discovery, RFC 7591
dynamic registration, consent page behind the passkey session, authorization-code + PKCE, rotating
refresh tokens with 1-year lifetime and reuse detection, RFC 7009 revocation), so MCP clients can
authorize in-browser and save tokens automatically instead of copying keys; `/admin` lists and
revokes authorized apps (grants). The auth-gatekeeper portal gains an active Sign out button wired
to its existing `POST /api/auth/logout` endpoint.
