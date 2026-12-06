import { pad2, parseDate } from "./dates";

const MS_PER_DAY = 86_400_000;

/**
 * Returns the ISO 8601 year-week label (for example `"2026-W49"`) for a
 * `YYYY-MM-DD` date or ISO timestamp, or `""` when the input is invalid.
 */
export function isoWeekLabel(value: string): string {
  const time = parseDate(value);
  if (time === null) return "";
  const date = new Date(time);
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const isoYear = date.getUTCFullYear();
  const yearStart = Date.UTC(isoYear, 0, 1);
  const week = Math.ceil(((date.getTime() - yearStart) / MS_PER_DAY + 1) / 7);
  return `${isoYear}-W${pad2(week)}`;
}
