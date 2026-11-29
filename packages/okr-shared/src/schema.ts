import { z } from 'zod';
import { normalizeState } from './normalize';
import {
  StoredOKRStateSchema,
  StoredObjectiveSchema,
  type OKRState,
  type StoredOKRState,
  type StoredObjective,
} from './types';

/**
 * Version of the stored OKR document. Bump this together with a new entry in
 * `STATE_MIGRATIONS` whenever a stored field is renamed, removed, or changes
 * meaning. Additive optional fields do not need a bump.
 */
export const CURRENT_STATE_VERSION = 2;

const RawStateSchema = z.record(z.string(), z.unknown());
type RawState = z.infer<typeof RawStateSchema>;

const SchemaVersionSchema = z.number().int().min(1);
const ObjectivesEnvelopeSchema = z
  .object({
    version: z.literal(CURRENT_STATE_VERSION),
    objectives: z.array(StoredObjectiveSchema),
  })
  .loose();

/**
 * Migrations from version N to N + 1. Each step receives the raw stored object
 * and must return the next shape. The chain runs before validation, so a step
 * may still see fields that the current types no longer describe.
 *
 * Example:
 *   1: (state) => ({ ...state, version: 2, objectives: ... })
 */
const STATE_MIGRATIONS: Record<number, (state: RawState) => RawState> = {
  // Version 2 replaced the three unit modes with plain numbers. The unit is
  // removed from every key result; authors can write it in the title instead.
  1: (state) => {
    const objectives = Array.isArray(state.objectives)
      ? state.objectives.map((objective) => {
          if (!objective || typeof objective !== 'object') return objective;
          const record = objective as Record<string, unknown>;
          if (!Array.isArray(record.keyResults)) return record;
          return {
            ...record,
            keyResults: record.keyResults.map((keyResult) => {
              if (!keyResult || typeof keyResult !== 'object') return keyResult;
              const { unit: _removed, ...rest } =
                keyResult as Record<string, unknown>;
              return rest;
            }),
          };
        })
      : state.objectives;
    return { ...state, version: 2, objectives };
  },
};

export const StateReadResultSchema = z.discriminatedUnion('status', [
  z.object({
    status: z.literal('ok'),
    state: StoredOKRStateSchema,
    migrated: z.boolean(),
  }),
  z.object({
    status: z.literal('invalid'),
    reason: z.string(),
  }),
  z.object({
    status: z.literal('newer'),
    version: z.number(),
  }),
]);

export type StateReadResult =
  | { status: 'ok'; state: OKRState; migrated: boolean }
  | { status: 'invalid'; reason: string }
  /** The value was written by a newer app version and must not be rewritten. */
  | { status: 'newer'; version: number };

/** Validates one stored objective, including legacy rows without dates. */
export function isStoredObjective(value: unknown): value is StoredObjective {
  return StoredObjectiveSchema.safeParse(value).success;
}

/** Validates the outer document without normalizing it. */
export function isStoredOKRState(value: unknown): value is StoredOKRState {
  return StoredOKRStateSchema.safeParse(value).success;
}

/**
 * Reads a persisted or synced document: checks the version, runs migrations,
 * then normalizes derived fields. Never throws and never rewrites the input.
 */
export function parseState(value: unknown): StateReadResult {
  const raw = RawStateSchema.safeParse(value);
  if (!raw.success) {
    return { status: 'invalid', reason: 'State is not an object' };
  }
  const versionParsed = SchemaVersionSchema.safeParse(raw.data.version);
  if (!versionParsed.success) {
    return { status: 'invalid', reason: 'State has no schema version' };
  }
  const version = versionParsed.data;
  if (version > CURRENT_STATE_VERSION) {
    return { status: 'newer', version };
  }

  let current: RawState = raw.data;
  let migrated = false;
  for (let from = version; from < CURRENT_STATE_VERSION; from += 1) {
    const migrate = STATE_MIGRATIONS[from];
    if (!migrate) {
      return {
        status: 'invalid',
        reason: `No migration from state version ${from}`,
      };
    }
    current = migrate(current);
    migrated = true;
  }

  if (!Array.isArray(current.objectives)) {
    return { status: 'invalid', reason: 'State has no objectives list' };
  }
  const parsed = ObjectivesEnvelopeSchema.safeParse(current);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    if (firstIssue?.path[0] === 'objectives' && typeof firstIssue.path[1] === 'number') {
      return {
        status: 'invalid',
        reason: `Objective ${firstIssue.path[1]} is malformed`,
      };
    }
    return {
      status: 'invalid',
      reason: `Migration left state at version ${String(current.version)}`,
    };
  }

  return {
    status: 'ok',
    state: normalizeState(parsed.data as StoredOKRState),
    migrated,
  };
}
