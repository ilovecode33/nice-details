import { describe, expect, test } from '@rstest/core';
import {
  CURRENT_STATE_VERSION,
  StateReadResultSchema,
  isStoredObjective,
  isStoredOKRState,
  parseState,
} from './schema';
import { createSampleState } from './sample';

describe('parseState', () => {
  test('accepts the current version and normalizes legacy dates', () => {
    const sample = createSampleState();
    const legacy = {
      version: 1,
      objectives: [
        {
          ...sample.objectives[0],
          startDate: undefined,
          endDate: undefined,
          period: '2026 Q4',
          extra: 'kept',
        },
      ],
    };

    const result = parseState(legacy);
    expect(result.status).toBe('ok');
    if (result.status !== 'ok') return;
    expect(result.migrated).toBe(true);
    expect(result.state.objectives[0]?.startDate).toBe('2026-10-01');
    expect(result.state.objectives[0]?.endDate).toBe('2026-12-31');
    expect(result.state.objectives[0]?.period).toBe('2026 Q4');
    // Unknown fields survive so a newer app can read them back.
    expect(
      (result.state.objectives[0] as unknown as Record<string, unknown>).extra,
    ).toBe('kept');
  });

  test('accepts key results with and without an optional description', () => {
    const sample = createSampleState();
    const withDescription = parseState(sample);
    expect(withDescription.status).toBe('ok');
    if (withDescription.status !== 'ok') return;
    expect(withDescription.state.objectives[0]?.keyResults[0]?.description).toBe(
      'Share of the sessions on the plan that actually happened.',
    );

    const withoutDescription = parseState({
      version: CURRENT_STATE_VERSION,
      objectives: [
        {
          ...sample.objectives[0],
          keyResults: [
            {
              id: 'kr-legacy',
              title: 'Legacy key result',
              start: 0,
              target: 10,
              current: 4,
              weight: 5,
            },
          ],
        },
      ],
    });
    expect(withoutDescription.status).toBe('ok');
    if (withoutDescription.status !== 'ok') return;
    expect(
      withoutDescription.state.objectives[0]?.keyResults[0]?.description,
    ).toBeUndefined();
  });

  test('rejects values that are not a document', () => {
    expect(parseState(null).status).toBe('invalid');
    expect(parseState({ objectives: [] }).status).toBe('invalid');
    expect(parseState({ version: 'one', objectives: [] }).status).toBe(
      'invalid',
    );
  });

  test('rejects malformed objectives instead of dropping them', () => {
    const result = parseState({
      version: 1,
      objectives: [{ id: 'x', title: 'Missing fields' }],
    });
    expect(result.status).toBe('invalid');
    if (result.status !== 'invalid') return;
    expect(result.reason).toContain('Objective 0');
  });

  test('keeps a shared profile on the document', () => {
    const result = parseState({
      version: 1,
      objectives: [],
      profile: { name: '  Ada  ', updatedAt: '2026-11-28T00:00:00.000Z' },
    });

    expect(result.status).toBe('ok');
    if (result.status !== 'ok') return;
    expect(result.state.profile).toEqual({
      name: 'Ada',
      updatedAt: '2026-11-28T00:00:00.000Z',
    });
  });

  test('reports a newer version without rewriting it', () => {
    const result = parseState({ version: 3, objectives: [] });
    expect(result).toEqual({ status: 'newer', version: 3 });
  });

  test('validates stored shapes without normalizing them', () => {
    const sample = createSampleState();
    expect(CURRENT_STATE_VERSION).toBe(2);
    expect(isStoredObjective(sample.objectives[0])).toBe(true);
    expect(isStoredObjective({ id: 'x' })).toBe(false);
    expect(isStoredOKRState(sample)).toBe(true);
    expect(isStoredOKRState({ version: 2 })).toBe(false);
  });

  test('reports a document without an objectives list', () => {
    expect(parseState({ version: 2 })).toEqual({
      status: 'invalid',
      reason: 'State has no objectives list',
    });
  });

  test('refuses versions below the supported minimum', () => {
    expect(parseState({ version: 0, objectives: [] })).toEqual({
      status: 'invalid',
      reason: 'State has no schema version',
    });
  });

  test('validates the discriminated read result', () => {
    expect(
      StateReadResultSchema.parse({ status: 'ok', state: createSampleState(), migrated: false })
        .status,
    ).toBe('ok');
    expect(StateReadResultSchema.parse({ status: 'invalid', reason: 'bad' })).toEqual({
      status: 'invalid',
      reason: 'bad',
    });
    expect(StateReadResultSchema.parse({ status: 'newer', version: 3 })).toEqual({
      status: 'newer',
      version: 3,
    });
    expect(StateReadResultSchema.safeParse({ status: 'unknown' }).success).toBe(false);
  });

  test('rejects non-finite numbers', () => {
    const sample = createSampleState();
    const badNumber = {
      ...sample,
      objectives: [
        {
          ...sample.objectives[0],
          keyResults: [{ ...sample.objectives[0].keyResults[0], current: Number.NaN }],
        },
      ],
    };

    expect(parseState(badNumber).status).toBe('invalid');
  });

  test('migrates version 1 documents by removing key result units', () => {
    const sample = createSampleState();
    const legacy = {
      ...sample,
      version: 1,
      objectives: sample.objectives.map((objective) => ({
        ...objective,
        keyResults: objective.keyResults.map((kr) => ({ ...kr, unit: 'percent' })),
      })),
    };

    const result = parseState(legacy);
    expect(result.status).toBe('ok');
    if (result.status !== 'ok') return;
    expect(result.migrated).toBe(true);
    expect(result.state.version).toBe(2);
    expect(
      result.state.objectives.every(
        (objective) =>
          objective.keyResults.every(
            (kr) => !('unit' in kr),
          ),
      ),
    ).toBe(true);
  });
});
