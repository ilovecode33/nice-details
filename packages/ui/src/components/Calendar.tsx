import { ChevronLeft, ChevronRight } from "lucide-react";
import { useContext, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { CalendarProps } from "@ilovecode33/ui-types";
import {
  addDays,
  addMonths,
  buildMonthGrid,
  clampIsoDate,
  firstDayOfWeek,
  formatFullDate,
  formatMonthTitle,
  isOutOfRange,
  isSameDay,
  normalizeRange,
  parseIsoDate,
  startOfMonth,
  toIsoDate,
  weekdayLabels,
} from "../calendar";
import { LocaleContext } from "../hooks/useLocale";
import styles from "./Calendar.module.css";

/**
 * Month grid for picking a single date. Fully controlled through `value` /
 * `onSelect`; `min`/`max` disable days outside the range. Roving focus follows
 * the WAI-ARIA grid pattern: arrows move by day or week, PageUp/PageDown by
 * month (Shift for year), Home/End to the week edges. Month, weekday and date
 * names come from `Intl` for `locale`; chrome labels are props with English
 * defaults.
 */
export function Calendar({
  value,
  onSelect,
  range,
  onHoverDate,
  min,
  max,
  locale: localeProp,
  weekStartsOn,
  onClear,
  autoFocus = false,
  labels,
  "aria-label": ariaLabel,
}: CalendarProps) {
  const contextLocale = useContext(LocaleContext)?.locale;
  const locale = localeProp ?? contextLocale ?? "en";
  const weekStart = weekStartsOn ?? firstDayOfWeek(locale);
  const [todayIso] = useState(() => toIsoDate(new Date()));

  const selected = parseIsoDate(value);
  const normalizedRange =
    range && (range.start || range.end) ? normalizeRange(range.start, range.end) : null;
  const initialFocus = clampIsoDate(selected ? value : todayIso, min, max);
  const [focusedIso, setFocusedIso] = useState(initialFocus);
  const [viewMonth, setViewMonth] = useState(() =>
    startOfMonth(parseIsoDate(initialFocus) ?? parseIsoDate(todayIso)!),
  );
  const gridRef = useRef<HTMLDivElement>(null);
  const shouldFocusRef = useRef(autoFocus);

  const weeks = useMemo(() => buildMonthGrid(viewMonth, weekStart), [viewMonth, weekStart]);
  const weekdays = useMemo(() => weekdayLabels(locale, weekStart), [locale, weekStart]);

  // Follow external value changes (e.g. typing into a paired field).
  useEffect(() => {
    const next = parseIsoDate(value);
    if (!next) return;
    setFocusedIso(value);
    setViewMonth(startOfMonth(next));
  }, [value]);

  // Move DOM focus only after a keyboard move or the initial autoFocus.
  useEffect(() => {
    if (!shouldFocusRef.current) return;
    shouldFocusRef.current = false;
    gridRef.current
      ?.querySelector<HTMLButtonElement>('button[tabindex="0"]')
      ?.focus({ preventScroll: true });
  }, [focusedIso, viewMonth]);

  function focusDate(date: Date) {
    const iso = clampIsoDate(toIsoDate(date), min, max);
    const next = parseIsoDate(iso) ?? date;
    shouldFocusRef.current = true;
    setFocusedIso(iso);
    setViewMonth(startOfMonth(next));
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const current = parseIsoDate(focusedIso);
    if (!current) return;
    const monthStep = event.shiftKey ? 12 : 1;
    const column = (current.getDay() - weekStart + 7) % 7;
    const moves: Record<string, Date> = {
      ArrowLeft: addDays(current, -1),
      ArrowRight: addDays(current, 1),
      ArrowUp: addDays(current, -7),
      ArrowDown: addDays(current, 7),
      PageUp: addMonths(current, -monthStep),
      PageDown: addMonths(current, monthStep),
      Home: addDays(current, -column),
      End: addDays(current, 6 - column),
    };
    const next = moves[event.key];
    if (!next) return;
    event.preventDefault();
    focusDate(next);
  }

  const previousLabel = labels?.previousMonth ?? "Previous month";
  const nextLabel = labels?.nextMonth ?? "Next month";
  const todayLabel = labels?.today ?? "Today";
  const clearLabel = labels?.clear ?? "Clear";
  const todayDisabled = isOutOfRange(todayIso, min, max);
  const titleId = useId();

  return (
    <div className={styles["ui-calendar"]}>
      <div className={styles["ui-calendar__head"]}>
        <button
          type="button"
          className={styles["ui-calendar__nav"]}
          aria-label={previousLabel}
          onClick={() => setViewMonth((month) => addMonths(month, -1))}
        >
          <ChevronLeft aria-hidden="true" />
        </button>
        <div id={titleId} className={styles["ui-calendar__title"]} aria-live="polite">
          {formatMonthTitle(locale, viewMonth)}
        </div>
        <button
          type="button"
          className={styles["ui-calendar__nav"]}
          aria-label={nextLabel}
          onClick={() => setViewMonth((month) => addMonths(month, 1))}
        >
          <ChevronRight aria-hidden="true" />
        </button>
      </div>

      <div
        ref={gridRef}
        role="grid"
        aria-labelledby={ariaLabel ? undefined : titleId}
        aria-label={ariaLabel}
        className={styles["ui-calendar__grid"]}
        onKeyDown={onKeyDown}
        onPointerLeave={onHoverDate ? () => onHoverDate(null) : undefined}
      >
        <div role="row" className={styles["ui-calendar__row"]}>
          {weekdays.map((weekday) => (
            <div
              key={weekday.long}
              role="columnheader"
              aria-label={weekday.long}
              className={styles["ui-calendar__weekday"]}
            >
              {weekday.short}
            </div>
          ))}
        </div>
        {weeks.map((week) => (
          <div key={toIsoDate(week[0])} role="row" className={styles["ui-calendar__row"]}>
            {week.map((day) => {
              const iso = toIsoDate(day);
              const outside = day.getMonth() !== viewMonth.getMonth();
              const disabled = isOutOfRange(iso, min, max);
              const isRangeStart = Boolean(normalizedRange && iso === normalizedRange.start);
              const isRangeEnd = Boolean(normalizedRange && iso === normalizedRange.end);
              const isInRange = Boolean(
                normalizedRange &&
                normalizedRange.start !== normalizedRange.end &&
                iso > normalizedRange.start &&
                iso < normalizedRange.end,
              );
              const isSelected =
                isRangeStart || isRangeEnd || (selected !== null && isSameDay(day, selected));
              const classes = [
                styles["ui-calendar__day"],
                outside ? styles["is-outside"] : "",
                iso === todayIso ? styles["is-today"] : "",
                isSelected ? styles["is-selected"] : "",
                isInRange ? styles["is-in-range"] : "",
                isRangeStart && !isRangeEnd ? styles["is-range-start"] : "",
                isRangeEnd && !isRangeStart ? styles["is-range-end"] : "",
              ]
                .filter(Boolean)
                .join(" ");
              return (
                <div key={iso} role="gridcell" aria-selected={isSelected}>
                  <button
                    type="button"
                    className={classes}
                    tabIndex={iso === focusedIso ? 0 : -1}
                    aria-label={formatFullDate(locale, day)}
                    aria-current={iso === todayIso ? "date" : undefined}
                    aria-disabled={disabled || undefined}
                    data-date={iso}
                    onPointerEnter={onHoverDate && !disabled ? () => onHoverDate(iso) : undefined}
                    onFocus={onHoverDate && !disabled ? () => onHoverDate(iso) : undefined}
                    onClick={() => {
                      if (disabled) return;
                      setFocusedIso(iso);
                      onSelect(iso);
                    }}
                  >
                    {day.getDate()}
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div className={styles["ui-calendar__foot"]}>
        <button
          type="button"
          className={styles["ui-calendar__action"]}
          disabled={todayDisabled}
          onClick={() => onSelect(todayIso)}
        >
          {todayLabel}
        </button>
        {onClear && (
          <button
            type="button"
            className={styles["ui-calendar__action"]}
            disabled={!selected && !normalizedRange}
            onClick={onClear}
          >
            {clearLabel}
          </button>
        )}
      </div>
    </div>
  );
}
