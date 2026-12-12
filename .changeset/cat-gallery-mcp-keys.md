---
"@ilovecode33/cat-gallery": patch
"@ilovecode33/auth-gatekeeper": patch
---

Add temporary API keys, an OAuth authorization server, and a remote MCP endpoint for agent-driven
photo management.

Cat-gallery: `/admin` can mint scoped, expiring `cgk_` keys (upload / manage, up to 1 year; only
SHA-256 hashes stored) and revoke them; ephemeral keys can never purge photos or manage other keys.
`POST /mcp` is a stateless Streamable-HTTP MCP endpoint served with the official SDK transport
(`agents` `createMcpHandler` + `@modelcontextprotocol/server`) exposing `upload_photo`,
`list_photos`, `update_photo`, `trash_photo`, `restore_photo`, and settings tools over the existing
admin catalog — no purge tool by design. `upload_photo` takes one client-compressed WebP artifact
under shared admission rules (≤ 2 MiB decoded, width ≤ 2400px, ≤ 8.64 MP; no minimum size), and a
standalone compressor CLI (`scripts/compress-upload.mjs`) produces admission-passing payloads
locally with source admission (≤ 32 MiB / ≤ 64 MP checked before decode). Manual `cgk_` keys, the
primary `ADMIN_TOKEN`, and browser sessions keep working on `/mcp` exactly as before.

Auth-gatekeeper: the portal Worker is now also the OAuth 2.0 authorization server for MCP resource
servers (`@cloudflare/workers-oauth-provider` split role): RFC 8414/9728 discovery, RFC 7591 dynamic
client registration (plus Client ID Metadata Documents), a passkey-session-backed consent page at
`/authorize`, authorization-code + PKCE, rotating refresh tokens (1-hour access, 1-year refresh,
reuse detection), and RFC 7009 revocation, with state in KV and token validation exposed to resource
servers over the existing service binding (`validateToken` RPC). MCP clients therefore authorize
in-browser and save tokens automatically instead of copying keys. The portal gains an active Sign
out button (wired to its existing `POST /api/auth/logout`) and an **Authorized apps** management
section listing and revoking OAuth grants.
