---
"@ilovecode33/cat-gallery": patch
"@ilovecode33/auth-gatekeeper": patch
---

Cat admin photo/trash lists now use stale-while-revalidate: a per-tab cache renders instantly on
revisit while the list revalidates in the background (no clearing, no empty-state flash on tab
switches or reloads), first visits show skeleton cards, and thumbnails show a Skeleton placeholder
that fades in on load (photos without a thumb variant show a placeholder graphic instead of a blank
box; motion respects `prefers-reduced-motion`).

The gatekeeper portal's OAuth grant management moves to its own **Authorized apps** page at `/apps`
(separate from passkey management on `/manage`, with nav between the two and Sign out on both), so
MCP authorization management stands alone from passkey administration.
