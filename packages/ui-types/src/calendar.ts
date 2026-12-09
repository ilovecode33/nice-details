/** Visible text for the calendar chrome; every label has an English default in the component. */
export interface CalendarLabels {
  previousMonth?: string;
  nextMonth?: string;
  today?: string;
  clear?: string;
}

/** Inclusive date interval represented by `YYYY-MM-DD` strings; empty string means unset. */
export interface DateRange {
  start: string;
  end: string;
}

/**
 * Quick-select range preset passed to `DateRangePicker`. Callers supply localized
 * `label` text plus either a relative span (`days` / `months`) or a custom
 * `resolve(anchor)` function.
 */
export interface DateRangePreset {
  /** Optional stable identifier; defaults to `label`. */
  id?: string;
  /** Visible chip label (localized by the consuming app). */
  label: string;
  /** Inclusive span in days from the anchor date (e.g. `7` for 1 week). */
  days?: number;
  /** Inclusive span in whole calendar months from the anchor date (e.g. `1`, `2`, `3`). */
  months?: number;
  /** Extend forward (`"future"`, default) or backward (`"past"`) from the anchor date. */
  direction?: "future" | "past";
  /** Custom range resolver overriding `days` and `months`. */
  resolve?: (anchor: Date) => DateRange;
}

export interface CalendarProps {
  /** Selected date as `YYYY-MM-DD`; empty string means no selection. */
  value: string;
  /** Called with the picked `YYYY-MM-DD` date. */
  onSelect: (value: string) => void;
  /** Optional highlighted inclusive date range (used by `DateRangePicker`). */
  range?: DateRange;
  /** Called when pointer/focus hovers a day cell so range pickers can preview the span. */
  onHoverDate?: (iso: string | null) => void;
  /** Inclusive lower bound as `YYYY-MM-DD`. */
  min?: string;
  /** Inclusive upper bound as `YYYY-MM-DD`. */
  max?: string;
  /** BCP 47 locale for month, weekday and date labels. Defaults to the `UIFoundation` locale, then `en`. */
  locale?: string;
  /** Override the locale's first weekday (`0` Sunday … `6` Saturday). */
  weekStartsOn?: number;
  /** Shows a clear button that calls this handler. */
  onClear?: () => void;
  /** Focus the active day on mount (used when the calendar opens in an overlay). */
  autoFocus?: boolean;
  labels?: CalendarLabels;
  /** Accessible name for the date grid. */
  "aria-label"?: string;
}

export interface DatePickerProps {
  /** Controlled value as `YYYY-MM-DD`. */
  value?: string;
  /** Uncontrolled initial value as `YYYY-MM-DD`. */
  defaultValue?: string;
  /** Called with the new `YYYY-MM-DD` value, or an empty string when cleared. */
  onChange?: (value: string) => void;
  min?: string;
  max?: string;
  disabled?: boolean;
  /** Shown while no date is selected. Defaults to "Select date". */
  placeholder?: string;
  /** Allow clearing the selection from the calendar. Defaults to `true`. */
  clearable?: boolean;
  id?: string;
  name?: string;
  className?: string;
  locale?: string;
  weekStartsOn?: number;
  labels?: CalendarLabels;
  /** Title of the mobile sheet and accessible name of the dialog. Defaults to "Choose date". */
  dialogLabel?: string;
  /** Label for the mobile sheet close button. Defaults to "Close". */
  closeLabel?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
}

export interface DateRangePickerProps {
  /** Controlled inclusive date range (`YYYY-MM-DD`). */
  value?: DateRange;
  /** Uncontrolled initial range. */
  defaultValue?: DateRange;
  /** Called when a complete range is picked, a preset is chosen, or the range is cleared. */
  onChange?: (value: DateRange) => void;
  /** Optional quick-range shortcuts such as 1 week, 1 month, 2 months, or 3 months. */
  presets?: readonly DateRangePreset[];
  /** Default direction for relative `days`/`months` presets. Defaults to `"future"`. */
  presetDirection?: "future" | "past";
  min?: string;
  max?: string;
  disabled?: boolean;
  /** Shown while no range is selected. Defaults to "Select date range". */
  placeholder?: string;
  /** Separator rendered between formatted start and end dates. Defaults to "–". */
  rangeSeparator?: string;
  /** Allow clearing the range from the calendar. Defaults to `true`. */
  clearable?: boolean;
  id?: string;
  /** Emits an ISO 8601 interval (`start/end`) in a hidden form input when set. */
  name?: string;
  className?: string;
  locale?: string;
  weekStartsOn?: number;
  labels?: CalendarLabels;
  /** Accessible label for the preset button group. Defaults to "Quick ranges". */
  presetsLabel?: string;
  /** Title of the mobile sheet and accessible name of the dialog. Defaults to "Choose date range". */
  dialogLabel?: string;
  /** Label for the mobile sheet close button. Defaults to "Close". */
  closeLabel?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
}
