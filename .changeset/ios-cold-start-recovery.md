---
"@ilovecode33/app-updates": patch
"@ilovecode33/okr-web": patch
---

Keep a cold start recoverable after iOS evicts the app's storage. The version check now aborts after
10 s (`timeoutMs`) so a stalled network cannot leave the About card on "Checking…" for minutes, and
the OKR database boot gives up after 12 s with a localized message plus the existing Try again
button, instead of sitting on the loading state when IndexedDB is slow to reopen.
