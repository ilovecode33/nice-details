---
"@ilovecode33/cat-gallery": patch
---

Add an adjustable playback speed on the display wall: a slider (0.25×–3×, persisted in localStorage,
hidden in fullscreen where +/− keys adjust it instead) drives the Presentation speed multiplier for
the pan glide. Also drop the `v` prefix from the corner version badge so it shows the bare app
version, and stop the Photos/Trash tabs from rendering one shared list: switching tabs now clears
the list first and keys every card by tab + photo id, forcing a full rebuild instead of reusing card
instances (and their edit drafts/purge-confirm state) across tabs.
