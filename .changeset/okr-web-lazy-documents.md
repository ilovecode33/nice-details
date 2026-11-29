---
"@ilovecode33/okr-web": patch
---

Move the privacy policy, help page, and open-source thanks out of the app copy: each localized
document is now its own lazy chunk (`src/documents/<locale>/<document>.ts`) loaded by `useDocument`,
with a loading state, a retry when the chunk cannot be fetched, and idle-time prefetching for the
active language so the pages still open offline.

`index` drops from ~33 kB to ~23 kB gz and the eager total from ~161 kB to ~149 kB, so an update
that only changes app code or short copy re-downloads about half of what it did before the chunk
work; opening a document fetches only that document in the current language (~1–2 kB gz).
