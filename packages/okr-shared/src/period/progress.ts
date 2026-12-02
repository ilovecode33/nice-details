import { parseDate, toDateOnly } from "./dates";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Status of an objective's time window. */
export type PeriodStatus = "upcoming" | "active" | "ended";

/** Countdown data for an objective's time window. */
export interface PeriodProgress {
  status: PeriodStatus;
  /** Days until the start (upcoming) or end (active); 0 when ended. */
  daysLeft: number;
  /** Elapsed percentage of the window, from 0 to 100. */
  percent: number;
}

/**
 * Counts down an objective's start/end window by whole days and elapsed
 * percentage. The end date is inclusive: on the last day the status is active
 * with 0 days left and 100% elapsed.
 */
export function periodProgress(
  startDate?: string,
  endDate?: string,
  now: Date | string = new Date(),
): PeriodProgress {
  if (!startDate || !endDate) {
    return { status: "ended", daysLeft: 0, percent: 100 };
  }
  const start = parseDate(startDate);
  const end = parseDate(endDate);
  const current = parseDate(toDateOnly(now));
  if (start === null || end === null || current === null || end < start) {
    return { status: "ended", daysLeft: 0, percent: 100 };
  }
  if (current < start) {
    return {
      status: "upcoming",
      daysLeft: Math.ceil((start - current) / DAY_MS),
      percent: 0,
    };
  }
  if (current > end) {
    return { status: "ended", daysLeft: 0, percent: 100 };
  }
  const total = end - start;
  const elapsed = current - start;
  return {
    status: "active",
    daysLeft: Math.ceil((end - current) / DAY_MS),
    percent: total <= 0 ? 100 : Math.min(100, Math.max(0, Math.round((elapsed / total) * 100))),
  };
}
