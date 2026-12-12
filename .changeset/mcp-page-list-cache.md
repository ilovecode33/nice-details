---
"@ilovecode33/cat-gallery": patch
"@ilovecode33/auth-gatekeeper": patch
---

Move MCP API-key management on its own view (`/admin/mcp`, switched in place via a Segmented control
with no page navigation) instead of a card among photo management, and stop the photo/trash lists
from reloading on every tab switch: the per-tab SWR cache now has a 30-second freshness window
(revisits within it make no request) and visited tabs stay mounted keep-alive style, so images are
never re-fetched on switch. The gatekeeper portal's Passkeys / Authorized apps switcher likewise
becomes an in-page Segmented control (URL kept in sync via `replaceState`) instead of link
navigation.
