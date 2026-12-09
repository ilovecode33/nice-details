/** Visible text for the calendar chrome; every label has an English default in the component. */
export interface CalendarLabels {
  previousMonth?: string;
  nextMonth?: string;
  today?: string;
  clear?: string;
}

export interface CalendarProps {
  /** Selected date as `YYYY-MM-DD`; empty string means no selection. */
  value: string;
  /** Called with the picked `YYYY-MM-DD` date. */
  onSelect: (value: string) => void;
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
