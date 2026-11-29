# @ilovecode33/state-machine

## 0.1.1

### Patch Changes

- b8fbf27: Keep library builds in place (`--no-clean`) so a build running next to a dev watcher does
  not remove `dist` and break app module resolution.

## 0.1.0

### Minor Changes

- 95ae1f6: Add `@ilovecode33/state-machine`, a minimal typed state machine (states, events, guards,
  actions; no interpreter, timers, or runtime dependencies), and move press handling onto it.
  `ui-core` exposes `createGestureMachine` (`idle → pressing → armed → dragging`) with long-press
  and scroll-handoff guards; `useDeform`/`Deformable` drive it from pointer events and report
  `onGesture` snapshots. `Select` and `Switch` consume those snapshots instead of keeping their own
  long-press timers, document listeners, pointer capture, and click suppression. The Switch arms
  after 250ms (the Select keeps 450ms), and `Field` captions no longer activate a Select or Switch
  inside them when clicked.
