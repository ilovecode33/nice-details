/** Locale-aware calendar labels built on `Intl`, so the library needs no dictionaries. */

interface WeekInfoLocale extends Intl.Locale {
  getWeekInfo?: () => { firstDay: number };
  weekInfo?: { firstDay: number };
}

const formatterCache = new Map<string, Intl.DateTimeFormat>();
const firstDayCache = new Map<string, number>();

function getFormatter(
  key: string,
  locale: string,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const cacheKey = `${key}:${locale}`;
  let formatter = formatterCache.get(cacheKey);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, options);
    formatterCache.set(cacheKey, formatter);
  }
  return formatter;
}

/** First day of the week for a locale as `0` (Sunday) to `6` (Saturday); defaults to Sunday. */
export function firstDayOfWeek(locale: string): number {
  const cached = firstDayCache.get(locale);
  if (cached !== undefined) return cached;
  let day = 0;
  try {
    const info = new Intl.Locale(locale) as WeekInfoLocale;
    const firstDay = (info.getWeekInfo?.() ?? info.weekInfo)?.firstDay;
    day = typeof firstDay === "number" ? firstDay % 7 : 0;
  } catch {
    day = 0;
  }
  firstDayCache.set(locale, day);
  return day;
}

export interface WeekdayLabel {
  short: string;
  long: string;
}

/** Weekday labels ordered from `weekStartsOn`. */
export function weekdayLabels(locale: string, weekStartsOn: number): WeekdayLabel[] {
  const short = getFormatter("weekday-short", locale, { weekday: "short" });
  const long = getFormatter("weekday-long", locale, { weekday: "long" });
  // 2024-01-07 is a Sunday.
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(2024, 0, 7 + ((weekStartsOn + index) % 7));
    return { short: short.format(date), long: long.format(date) };
  });
}

export function formatMonthTitle(locale: string, date: Date): string {
  return getFormatter("month-title", locale, { year: "numeric", month: "long" }).format(date);
}

/** Full date for assistive technology, e.g. "Monday, March 3, 2025". */
export function formatFullDate(locale: string, date: Date): string {
  return getFormatter("full-date", locale, { dateStyle: "full" }).format(date);
}

/** Compact date shown inside the picker trigger. */
export function formatDisplayDate(locale: string, date: Date): string {
  return getFormatter("display-date", locale, { dateStyle: "medium" }).format(date);
}
