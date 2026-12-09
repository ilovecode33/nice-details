import { CalendarRange } from "lucide-react";
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import type { DateRange, DateRangePreset, DateRangePickerProps } from "@ilovecode33/ui-types";
import {
  EMPTY_DATE_RANGE,
  formatDateRange,
  normalizeRange,
  rangesEqual,
  resolvePresetRange,
} from "../calendar";
import { useAnchoredPanel } from "../hooks/datePicker/useAnchoredPanel";
import { useMenuExitPhase } from "../hooks/select/useMenuExitPhase";
import { LocaleContext } from "../hooks/useLocale";
import { Calendar } from "./Calendar";
import { Sheet } from "./Sheet";
import { renderInPortal } from "./renderInPortal";
import styles from "./DateRangePicker.module.css";

const COMPACT_QUERY = "(max-width: 767px)";

function isCompactViewport(): boolean {
  return typeof window !== "undefined" && Boolean(window.matchMedia?.(COMPACT_QUERY).matches);
}

/**
 * Themed date-range picker: a field-style trigger that opens a range calendar
 * with optional caller-supplied quick-range presets (e.g. 1 week, 1 month,
 * 2 months, 3 months). On wide viewports the picker floats anchored under the
 * trigger; below 768px it opens in a bottom `Sheet`. Controlled via `value` /
 * `onChange` (`{ start, end }` as `YYYY-MM-DD`) or uncontrolled via
 * `defaultValue`. Picking two dates or clicking a preset commits the range and
 * closes; Escape, outside press, and Clear work cleanly with English defaults
 * for all visible chrome labels.
 */
export function DateRangePicker({
  value,
  defaultValue = EMPTY_DATE_RANGE,
  onChange,
  presets,
  presetDirection = "future",
  min,
  max,
  disabled = false,
  placeholder = "Select date range",
  rangeSeparator = "–",
  clearable = true,
  id,
  name,
  className = "",
  locale: localeProp,
  weekStartsOn,
  labels,
  presetsLabel = "Quick ranges",
  dialogLabel = "Choose date range",
  closeLabel = "Close",
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
}: DateRangePickerProps) {
  const contextLocale = useContext(LocaleContext)?.locale;
  const locale = localeProp ?? contextLocale ?? "en";
  const [internal, setInternal] = useState<DateRange>(defaultValue);
  const current = value ?? internal;
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const [draftStart, setDraftStart] = useState<string | null>(null);
  const [hoverIso, setHoverIso] = useState<string | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const desktopOpen = open && !compact;
  const {
    mounted: panelMounted,
    phase: panelPhase,
    onMenuAnimationEnd,
  } = useMenuExitPhase(desktopOpen);
  const panelStyle = useAnchoredPanel(desktopOpen, triggerRef, panelRef);

  const [today] = useState(() => new Date());
  const resolvedPresets = useMemo(
    () =>
      (presets ?? []).map((preset) => ({
        preset,
        range: resolvePresetRange(preset, today, presetDirection, min, max),
      })),
    [presets, today, presetDirection, min, max],
  );

  const close = useCallback((restoreFocus: boolean) => {
    setOpen(false);
    setDraftStart(null);
    setHoverIso(null);
    if (restoreFocus) triggerRef.current?.focus();
  }, []);

  const commit = useCallback(
    (next: DateRange) => {
      const normalized =
        next.start || next.end ? normalizeRange(next.start, next.end) : EMPTY_DATE_RANGE;
      if (value === undefined) setInternal(normalized);
      onChange?.(normalized);
      close(true);
    },
    [value, onChange, close],
  );

  function toggle() {
    if (disabled) return;
    if (open) {
      close(false);
      return;
    }
    setCompact(isCompactViewport());
    setDraftStart(null);
    setHoverIso(null);
    setOpen(true);
  }

  function handleDaySelect(iso: string) {
    if (!draftStart) {
      setDraftStart(iso);
      setHoverIso(null);
      return;
    }
    commit(normalizeRange(draftStart, iso));
  }

  function handlePresetSelect(_preset: DateRangePreset, range: DateRange) {
    commit(range);
  }

  useEffect(() => {
    if (!desktopOpen) return;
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
  }, [desktopOpen, close]);

  function onTriggerKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" && !open && !disabled) {
      event.preventDefault();
      toggle();
    }
  }

  const displayRange: DateRange = draftStart
    ? normalizeRange(draftStart, hoverIso ?? draftStart)
    : current;
  const formattedTrigger = formatDateRange(locale, current, rangeSeparator);
  const calendarValue = draftStart ?? current.start;

  const pickerBody = (
    <div className={styles["ui-daterange__content"]}>
      {resolvedPresets.length > 0 && (
        <div className={styles["ui-daterange__presets"]} role="group" aria-label={presetsLabel}>
          {resolvedPresets.map(({ preset, range }) => {
            const active = !draftStart && Boolean(current.start) && rangesEqual(current, range);
            return (
              <button
                key={preset.id ?? preset.label}
                type="button"
                className={[styles["ui-daterange__preset"], active ? styles["is-active"] : ""]
                  .filter(Boolean)
                  .join(" ")}
                aria-pressed={active}
                onClick={() => handlePresetSelect(preset, range)}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      )}
      <Calendar
        autoFocus
        value={calendarValue}
        range={displayRange}
        onHoverDate={draftStart ? setHoverIso : undefined}
        min={min}
        max={max}
        locale={locale}
        weekStartsOn={weekStartsOn}
        labels={labels}
        aria-label={dialogLabel}
        onSelect={handleDaySelect}
        onClear={clearable ? () => commit(EMPTY_DATE_RANGE) : undefined}
      />
    </div>
  );

  const panelLeaving = panelPhase === "leaving";

  return (
    <>
      <div className={[styles["ui-daterange"], className].filter(Boolean).join(" ")}>
        <button
          ref={triggerRef}
          id={id}
          type="button"
          className={styles["ui-daterange__trigger"]}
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
              formattedTrigger
                ? styles["ui-daterange__value"]
                : `${styles["ui-daterange__value"]} ${styles["ui-daterange__placeholder"]}`
            }
          >
            {formattedTrigger || placeholder}
          </span>
          <span className={styles["ui-daterange__icon"]} aria-hidden="true">
            <CalendarRange />
          </span>
        </button>
        {name && (
          <input
            type="hidden"
            name={name}
            value={current.start && current.end ? `${current.start}/${current.end}` : ""}
          />
        )}
      </div>

      {panelMounted &&
        !compact &&
        renderInPortal(
          <div
            ref={panelRef}
            role="dialog"
            aria-hidden={panelLeaving || undefined}
            aria-label={dialogLabel}
            className={styles["ui-daterange__panel"]}
            data-phase={panelPhase}
            style={panelStyle}
            onAnimationEnd={onMenuAnimationEnd}
          >
            {pickerBody}
          </div>,
        )}

      <Sheet
        open={open && compact}
        onClose={() => close(true)}
        title={dialogLabel}
        closeLabel={closeLabel}
      >
        {pickerBody}
      </Sheet>
    </>
  );
}
