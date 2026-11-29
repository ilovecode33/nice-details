---
"@ilovecode33/ui": minor
"@ilovecode33/ui-core": minor
"@ilovecode33/ui-types": minor
"@ilovecode33/okr-web": patch
---

Confirm saves in My OKRs with a toast: saving an objective, a key-result value, or the profile name
now shows a short success message that times out or can be dismissed. `Toast` gains an exit
animation: it keeps its message while animating out, then unmounts and calls the new `onExited` prop
(instantly under `prefers-reduced-motion`), so a host can sequence messages without overlap. `Toast`
also accepts a `--toast-offset` custom property so a host with a floating bottom bar can lift it
clear of the dock.

The single-slot host now lives in the library instead of the app: `toastMachine` in
`@ilovecode33/ui-core` (built on `@ilovecode33/state-machine`) owns the lifecycle
`hidden → shown → leaving → hidden`, merge-by-message counting, and the newest-request-wins rule,
with its types in `@ilovecode33/ui-types`. `useToast` in `@ilovecode33/ui` keeps the countdown and
drives `Toast`, so an app only renders the toast and composes the optional repeat count. Identical
messages merge into one toast with a `×N` count and restart the countdown; different messages
replace the current toast after it leaves.
