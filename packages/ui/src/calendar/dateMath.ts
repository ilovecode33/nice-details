/** Calendar date helpers. Dates are local-calendar days; ISO strings are `YYYY-MM-DD`. */

const ISO_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Format a date as a local `YYYY-MM-DD` string. */
export function toIsoDate(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Parse a strict `YYYY-MM-DD` string into a local date, or `null` when malformed or impossible. */
export function parseIsoDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const match = ISO_PATTERN.exec(value);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return toIsoDate(date) === value ? date : null;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Move by whole months, clamping the day so Jan 31 + 1 month lands on the last day of Feb. */
export function addMonths(date: Date, months: number): Date {
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return new Date(target.getFullYear(), target.getMonth(), Math.min(date.getDate(), lastDay));
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function isSameDay(a: Date, b: Date): boolean {
  return toIsoDate(a) === toIsoDate(b);
}

/** Build a stable 6-week grid (42 days) so the calendar height never jumps between months. */
export function buildMonthGrid(viewMonth: Date, weekStartsOn: number): Date[][] {
  const first = startOfMonth(viewMonth);
  const offset = (first.getDay() - weekStartsOn + 7) % 7;
  const gridStart = addDays(first, -offset);
  return Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => addDays(gridStart, week * 7 + day)),
  );
}

/** True when an ISO date falls outside the inclusive `min`/`max` bounds. */
export function isOutOfRange(iso: string, min?: string, max?: string): boolean {
  if (min && iso < min) return true;
  if (max && iso > max) return true;
  return false;
}

/** Clamp an ISO date into the inclusive `min`/`max` bounds. */
export function clampIsoDate(iso: string, min?: string, max?: string): string {
  if (min && iso < min) return min;
  if (max && iso > max) return max;
  return iso;
}
