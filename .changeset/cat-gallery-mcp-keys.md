---
"@ilovecode33/cat-gallery": patch
---

Add temporary API keys and a remote MCP endpoint for agent-driven photo management. `/admin` can now
mint scoped, expiring `cgk_` keys (upload / manage; only SHA-256 hashes stored in the new
`admin_api_keys` table) and revoke them; ephemeral keys can never purge photos or manage other keys.
`POST /mcp` is a stateless Streamable-HTTP MCP endpoint (Bearer key or `ADMIN_TOKEN`) exposing
`upload_photo`, `list_photos`, `update_photo`, `trash_photo`, `restore_photo`, and settings tools
over the existing admin catalog — no purge tool by design. `upload_photo` takes one
client-compressed WebP artifact under shared admission rules (≤ 2 MiB decoded, width ≤ 2400px, ≤
8.64 MP; no minimum size), and a new standalone compressor CLI (`scripts/compress-upload.mjs`)
produces admission-passing payloads locally with source admission (≤ 32 MiB / ≤ 64 MP checked before
decode).
