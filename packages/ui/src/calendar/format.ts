/** Locale-aware calendar labels built on `Intl`, so the library needs no dictionaries. */

interface WeekInfoLocale extends Intl.Locale {
  getWeekInfo?: () => { firstDay: number };
  weekInfo?: { firstDay: number };
}

/** First day of the week for a locale as `0` (Sunday) to `6` (Saturday); defaults to Sunday. */
export function firstDayOfWeek(locale: string): number {
  try {
    const info = new Intl.Locale(locale) as WeekInfoLocale;
    const firstDay = (info.getWeekInfo?.() ?? info.weekInfo)?.firstDay;
    return typeof firstDay === "number" ? firstDay % 7 : 0;
  } catch {
    return 0;
  }
}

export interface WeekdayLabel {
  short: string;
  long: string;
}

/** Weekday labels ordered from `weekStartsOn`. */
export function weekdayLabels(locale: string, weekStartsOn: number): WeekdayLabel[] {
  const short = new Intl.DateTimeFormat(locale, { weekday: "short" });
  const long = new Intl.DateTimeFormat(locale, { weekday: "long" });
  // 2024-01-07 is a Sunday.
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(2024, 0, 7 + ((weekStartsOn + index) % 7));
    return { short: short.format(date), long: long.format(date) };
  });
}

export function formatMonthTitle(locale: string, date: Date): string {
  return new Intl.DateTimeFormat(locale, { year: "numeric", month: "long" }).format(date);
}

/** Full date for assistive technology, e.g. "Monday, March 3, 2025". */
export function formatFullDate(locale: string, date: Date): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "full" }).format(date);
}

/** Compact date shown inside the picker trigger. */
export function formatDisplayDate(locale: string, date: Date): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(date);
}
