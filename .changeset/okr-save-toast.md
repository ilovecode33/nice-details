---
"@ilovecode33/ui": minor
"@ilovecode33/okr-web": patch
---

Confirm saves in My OKRs with a toast: saving an objective, a key-result value, or the profile name
now shows a short success message that times out or can be dismissed. `Toast` gains an exit
animation: it keeps its message while animating out, then unmounts and calls the new `onExited` prop
(instantly under `prefers-reduced-motion`), so a host can queue messages without overlap. `Toast`
also accepts a `--toast-offset` custom property so a host with a floating bottom bar can lift it
clear of the dock. The My OKRs host keeps a single slot: identical messages merge into one toast
with a repeat count (`Progress saved × 2`) and restart the countdown, different messages replace the
current toast after it leaves, and the newest message wins while one is leaving.
