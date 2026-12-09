import type { DateRange, DateRangePreset } from "@ilovecode33/ui-types";
import { addDays, addMonths, clampIsoDate, parseIsoDate, toIsoDate } from "./dateMath";
import { formatDisplayDate } from "./format";

export const EMPTY_DATE_RANGE: DateRange = { start: "", end: "" };

/** Orders two ISO dates into an inclusive `DateRange` (`start <= end`). */
export function normalizeRange(a: string, b: string): DateRange {
  if (!a && !b) return EMPTY_DATE_RANGE;
  if (!a) return { start: b, end: b };
  if (!b) return { start: a, end: a };
  return a <= b ? { start: a, end: b } : { start: b, end: a };
}

/** True when both ranges have identical `start` and `end` ISO dates. */
export function rangesEqual(a: DateRange, b: DateRange): boolean {
  return a.start === b.start && a.end === b.end;
}

/** True when `iso` falls strictly inside or on the boundary of a complete range. */
export function isDateInRange(iso: string, range?: DateRange): boolean {
  if (!range?.start || !range.end) return false;
  const { start, end } = normalizeRange(range.start, range.end);
  return iso >= start && iso <= end;
}

/**
 * Resolves a quick-range preset relative to `anchor`, clamping into inclusive
 * `min`/`max` bounds when provided.
 *
 * Inclusive semantics:
 * - `days: 7` ("1 week") starting `2026-04-01` resolves to `2026-04-01` – `2026-04-07` (7 days).
 * - `months: 1` ("1 month") starting `2026-04-01` resolves to `2026-04-01` – `2026-04-30`.
 */
export function resolvePresetRange(
  preset: DateRangePreset,
  anchor: Date,
  defaultDirection: "future" | "past" = "future",
  min?: string,
  max?: string,
): DateRange {
  let raw: DateRange;
  if (preset.resolve) {
    raw = preset.resolve(anchor);
  } else {
    const direction = preset.direction ?? defaultDirection;
    const anchorIso = toIsoDate(anchor);
    if (typeof preset.months === "number" && preset.months > 0) {
      if (direction === "past") {
        const start = addDays(addMonths(anchor, -preset.months), 1);
        raw = { start: toIsoDate(start), end: anchorIso };
      } else {
        const end = addDays(addMonths(anchor, preset.months), -1);
        raw = { start: anchorIso, end: toIsoDate(end) };
      }
    } else if (typeof preset.days === "number" && preset.days > 0) {
      const span = Math.max(0, Math.round(preset.days) - 1);
      if (direction === "past") {
        raw = { start: toIsoDate(addDays(anchor, -span)), end: anchorIso };
      } else {
        raw = { start: anchorIso, end: toIsoDate(addDays(anchor, span)) };
      }
    } else {
      raw = { start: anchorIso, end: anchorIso };
    }
  }

  const ordered = normalizeRange(raw.start, raw.end);
  if (!ordered.start) return EMPTY_DATE_RANGE;
  return normalizeRange(clampIsoDate(ordered.start, min, max), clampIsoDate(ordered.end, min, max));
}

/** Formats a complete or partial range for display inside a trigger button. */
export function formatDateRange(locale: string, range: DateRange, separator = "–"): string {
  const start = parseIsoDate(range.start);
  const end = parseIsoDate(range.end);
  if (!start && !end) return "";
  if (start && end) {
    const startText = formatDisplayDate(locale, start);
    if (range.start === range.end) return startText;
    return `${startText} ${separator} ${formatDisplayDate(locale, end)}`;
  }
  const only = start ?? end!;
  return `${formatDisplayDate(locale, only)} ${separator} …`;
}
