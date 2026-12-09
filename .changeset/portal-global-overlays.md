---
"@ilovecode33/ui-types": minor
"@ilovecode33/ui": minor
"@ilovecode33/ui-landing": minor
"@ilovecode33/okr-web": patch
---

Add the `DateRangePicker` component (`@ilovecode33/ui` + `@ilovecode33/ui-types`) supporting
two-click calendar range selection with hover preview, caller-supplied quick-range presets (such as
1 week, 1 month, 2 months, and 3 months), mobile bottom `Sheet` presentation, and range band
highlighting in `Calendar`, plus memoized `Intl.DateTimeFormat` instances for instant opening.

Portal `Toast`, `Sheet`, `AlertDialog`, `ActionSheet`, and `PhotoViewer` directly to `document.body`
so ancestor `backdrop-filter` or `transform` containers (such as `Card` in the T0 showcase) never
trap their `position: fixed` viewport positioning.

Add built-in auto-dismiss (`duration`, defaulting to `3000ms` when `onDismiss` is provided; `0` to
disable) to `Toast` and tighten `DEFAULT_TOAST_DURATION_MS` from `4000ms` to `3000ms` so standalone
toasts dismiss automatically instead of lingering indefinitely.

Add a spring-animated sliding selection indicator and dot scale transition to `RadioGroup` (with
`:active` tactile feedback, `:focus-visible` ring, and `prefers-reduced-motion` support), and add
open/close scale-and-fade transitions to `Select`.
