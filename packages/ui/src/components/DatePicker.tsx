import { CalendarDays } from "lucide-react";
import {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import type { DatePickerProps } from "@ilovecode33/ui-types";
import { formatDisplayDate, parseIsoDate } from "../calendar";
import { useAnchoredPanel } from "../hooks/datePicker/useAnchoredPanel";
import { LocaleContext } from "../hooks/useLocale";
import { Calendar } from "./Calendar";
import { Sheet } from "./Sheet";
import styles from "./DatePicker.module.css";

const COMPACT_QUERY = "(max-width: 767px)";

function isCompactViewport(): boolean {
  return typeof window !== "undefined" && Boolean(window.matchMedia?.(COMPACT_QUERY).matches);
}

/**
 * Themed date picker: a field-style trigger that opens a month calendar. On
 * wide viewports the calendar floats under the trigger; below 768px it opens in
 * a bottom `Sheet`. Controlled via `value` / `onChange` (`YYYY-MM-DD`, empty
 * string when cleared) or uncontrolled via `defaultValue`. Escape, outside
 * press and picking a day close it and return focus to the trigger. `min` /
 * `max` disable days; dates are formatted with `Intl` for `locale`, and all
 * visible chrome text comes from `placeholder`, `labels`, `dialogLabel` and
 * `closeLabel` with English defaults.
 */
export function DatePicker({
  value,
  defaultValue = "",
  onChange,
  min,
  max,
  disabled = false,
  placeholder = "Select date",
  clearable = true,
  id,
  name,
  className = "",
  locale: localeProp,
  weekStartsOn,
  labels,
  dialogLabel = "Choose date",
  closeLabel = "Close",
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
}: DatePickerProps) {
  const contextLocale = useContext(LocaleContext)?.locale;
  const locale = localeProp ?? contextLocale ?? "en";
  const [internal, setInternal] = useState(defaultValue);
  const current = value ?? internal;
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelStyle = useAnchoredPanel(open && !compact, triggerRef, panelRef);

  const selected = parseIsoDate(current);

  const close = useCallback((restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  }, []);

  function commit(next: string) {
    if (value === undefined) setInternal(next);
    onChange?.(next);
    close(true);
  }

  function toggle() {
    if (disabled) return;
    if (open) {
      close(false);
      return;
    }
    setCompact(isCompactViewport());
    setOpen(true);
  }

  useEffect(() => {
    if (!open || compact) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      close(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        close(true);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [open, compact, close]);

  function onTriggerKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" && !open && !disabled) {
      event.preventDefault();
      toggle();
    }
  }

  const calendar = (
    <Calendar
      autoFocus
      value={current}
      min={min}
      max={max}
      locale={locale}
      weekStartsOn={weekStartsOn}
      labels={labels}
      aria-label={dialogLabel}
      onSelect={commit}
      onClear={clearable ? () => commit("") : undefined}
    />
  );

  return (
    <>
      <div className={[styles["ui-datepicker"], className].filter(Boolean).join(" ")}>
        <button
          ref={triggerRef}
          id={id}
          type="button"
          className={styles["ui-datepicker__trigger"]}
          disabled={disabled}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          aria-invalid={ariaInvalid}
          data-open={open || undefined}
          onClick={toggle}
          onKeyDown={onTriggerKeyDown}
        >
          <span
            className={
              selected
                ? styles["ui-datepicker__value"]
                : `${styles["ui-datepicker__value"]} ${styles["ui-datepicker__placeholder"]}`
            }
          >
            {selected ? formatDisplayDate(locale, selected) : placeholder}
          </span>
          <span className={styles["ui-datepicker__icon"]} aria-hidden="true">
            <CalendarDays />
          </span>
        </button>
        {name && <input type="hidden" name={name} value={current} />}
      </div>

      {open &&
        !compact &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={panelRef}
            role="dialog"
            aria-label={dialogLabel}
            className={styles["ui-datepicker__panel"]}
            style={panelStyle}
          >
            {calendar}
          </div>,
          document.body,
        )}

      <Sheet
        open={open && compact}
        onClose={() => close(true)}
        title={dialogLabel}
        closeLabel={closeLabel}
      >
        {calendar}
      </Sheet>
    </>
  );
}
