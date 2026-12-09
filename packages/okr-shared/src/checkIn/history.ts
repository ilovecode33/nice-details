import { toDateOnly } from "../period";
import type { KeyResultCheckIn, KeyResultConfidence } from "../types";

/** Maximum check-in points retained per key result to keep sync payloads compact. */
export const MAX_KEY_RESULT_CHECK_INS = 30;

/**
 * Appends a progress check-in, coalescing multiple edits on the same calendar
 * day so rapid stepper adjustments produce one clean daily point.
 */
export function appendKeyResultCheckIn(
  existing: readonly KeyResultCheckIn[] | undefined,
  entry: { at: string; value: number; confidence?: KeyResultConfidence },
  maxEntries = MAX_KEY_RESULT_CHECK_INS,
): KeyResultCheckIn[] {
  const day = toDateOnly(entry.at);
  const next: KeyResultCheckIn[] = existing ? existing.slice() : [];
  const normalized: KeyResultCheckIn = {
    at: entry.at,
    value: entry.value,
    ...(entry.confidence ? { confidence: entry.confidence } : {}),
  };

  const sameDayIndex = next.findIndex((item) => toDateOnly(item.at) === day);
  if (sameDayIndex >= 0) {
    const prev = next[sameDayIndex];
    next[sameDayIndex] = {
      ...normalized,
      ...(normalized.confidence
        ? { confidence: normalized.confidence }
        : prev.confidence
          ? { confidence: prev.confidence }
          : {}),
    };
  } else {
    next.push(normalized);
  }

  next.sort((a, b) => a.at.localeCompare(b.at));
  return next.length > maxEntries ? next.slice(next.length - maxEntries) : next;
}

/** Merges two devices' check-in lists by calendar day, keeping the newer entry per day. */
export function mergeKeyResultCheckIns(
  local: readonly KeyResultCheckIn[] | undefined,
  remote: readonly KeyResultCheckIn[] | undefined,
  maxEntries = MAX_KEY_RESULT_CHECK_INS,
): KeyResultCheckIn[] | undefined {
  if (!local?.length && !remote?.length) return undefined;
  const byDay = new Map<string, KeyResultCheckIn>();
  for (const item of [...(local ?? []), ...(remote ?? [])]) {
    const day = toDateOnly(item.at) || item.at;
    const prev = byDay.get(day);
    if (!prev || item.at > prev.at) {
      byDay.set(day, item);
    }
  }
  const merged = [...byDay.values()].sort((a, b) => a.at.localeCompare(b.at));
  return merged.length > maxEntries ? merged.slice(merged.length - maxEntries) : merged;
}
