---
"@ilovecode33/cat-gallery": patch
---

Fix the photo wall ignoring newly uploaded photos. The wall strip was persisted to sessionStorage
and restored unconditionally, so a strip built when the gallery had fewer photos (e.g. a single
photo repeated across every tile) shadowed the current manifest for the whole session — uploads
never appeared and purged photos kept rendering as broken frames. Restored strips are now validated
against the current gallery's photo ids, and the strip rebuilds whenever the gallery set changes
(uploads/purges); an empty manifest (still loading/failed) keeps the last good strip.
