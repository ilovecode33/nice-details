import { z } from 'zod';
import {
  addMonths,
  quarterLabel,
  quarterRange,
  toDateOnly,
  todayIso,
} from './period';
import {
  UserProfileSchema,
  type DeletedItems,
  type Objective,
  type OKRState,
  type StoredObjective,
  type StoredOKRState,
  type UserProfile,
} from './types';

const RawRecordSchema = z.record(z.string(), z.unknown());

/**
 * Fills in start/end dates for objectives saved before periods became date
 * windows. Quarter labels such as "2026 Q4" are expanded; anything else falls
 * back to the creation date plus two months. The period label is always
 * recomputed from the resulting dates.
 */
export function normalizeObjective(objective: StoredObjective): Objective {
  const range = quarterRange(objective.period);
  const startDate =
    objective.startDate ||
    range?.startDate ||
    toDateOnly(objective.createdAt) ||
    todayIso();
  const endDate =
    objective.endDate ||
    (range && range.startDate === startDate ? range.endDate : undefined) ||
    addMonths(startDate, 2);

  return {
    ...objective,
    startDate,
    endDate,
    period: quarterLabel(startDate),
  };
}

/** Keeps only the id-to-timestamp entries a tombstone map can hold. */
function normalizeTombstones(
  value: unknown,
): Record<string, string> | undefined {
  const parsed = RawRecordSchema.safeParse(value);
  if (!parsed.success) return undefined;
  const entries = Object.entries(parsed.data).filter(
    (entry): entry is [string, string] => typeof entry[1] === 'string',
  );
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

function normalizeDeleted(value: unknown): DeletedItems | undefined {
  const parsed = RawRecordSchema.safeParse(value);
  if (!parsed.success) return undefined;
  const objectives = normalizeTombstones(parsed.data.objectives);
  const keyResults = normalizeTombstones(parsed.data.keyResults);
  if (!objectives && !keyResults) return undefined;
  return {
    ...(objectives ? { objectives } : {}),
    ...(keyResults ? { keyResults } : {}),
  };
}

/** Keeps a valid shared profile; an empty name is meaningful (cleared). */
function normalizeProfile(value: unknown): UserProfile | undefined {
  const parsed = UserProfileSchema.safeParse(value);
  if (!parsed.success) return undefined;
  return {
    name: parsed.data.name.trim().slice(0, 40),
    updatedAt: parsed.data.updatedAt,
  };
}

/** Normalizes every objective in a persisted state. */
export function normalizeState(state: StoredOKRState): OKRState {
  const { deleted: rawDeleted, profile: rawProfile, ...rest } = state;
  const deleted = normalizeDeleted(rawDeleted);
  const profile = normalizeProfile(rawProfile);
  return {
    ...rest,
    objectives: rest.objectives.map(normalizeObjective),
    ...(deleted ? { deleted } : {}),
    ...(profile ? { profile } : {}),
  };
}
