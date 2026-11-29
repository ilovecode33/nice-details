import { describe, expect, test } from '@rstest/core';
import {
  DeletedItemsSchema,
  KRUnitSchema,
  KeyResultSchema,
  OKRStateSchema,
  ObjectiveSchema,
  ObjectiveSortSchema,
  STORAGE_KEY,
  StoredOKRStateSchema,
  StoredObjectiveSchema,
  UserProfileSchema,
} from './types';
import type { KeyResult, Objective } from './types';

function keyResult(overrides: Partial<KeyResult> = {}): KeyResult {
  return {
    id: 'kr',
    title: 'Key result',
    start: 0,
    target: 100,
    current: 50,
    unit: 'percent',
    weight: 5,
    ...overrides,
  };
}

function objective(overrides: Partial<Objective> = {}): Objective {
  return {
    id: 'objective',
    title: 'Objective',
    note: '',
    period: '2026 Q4',
    startDate: '2026-10-01',
    endDate: '2026-12-31',
    keyResults: [keyResult()],
    createdAt: '2026-10-01T00:00:00.000Z',
    updatedAt: '2026-10-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('domain schemas', () => {
  test('accepts only supported key result units', () => {
    expect(KRUnitSchema.parse('percent')).toBe('percent');
    expect(KRUnitSchema.parse('number')).toBe('number');
    expect(KRUnitSchema.parse('currency')).toBe('currency');
    expect(KRUnitSchema.safeParse('points').success).toBe(false);
  });

  test('validates key results but preserves unknown fields', () => {
    expect(KeyResultSchema.safeParse(keyResult()).success).toBe(true);
    expect(
      KeyResultSchema.safeParse(keyResult({ unit: 'points' as KeyResult['unit'] })).success,
    ).toBe(false);
    const { current: _current, ...missing } = keyResult();
    expect(KeyResultSchema.safeParse(missing).success).toBe(false);
    expect(KeyResultSchema.parse({ ...keyResult(), extra: 'kept' })).toMatchObject({
      extra: 'kept',
    });
    expect(KeyResultSchema.safeParse(keyResult({ updatedAt: '2026-11-01' })).success).toBe(true);
    expect(
      KeyResultSchema.safeParse(keyResult({ current: Number.NaN })).success,
    ).toBe(false);
  });

  test('requires objective dates in the current shape', () => {
    expect(ObjectiveSchema.safeParse(objective()).success).toBe(true);
    const { startDate: _startDate, ...legacy } = objective();
    expect(ObjectiveSchema.safeParse(legacy).success).toBe(false);
    expect(StoredObjectiveSchema.safeParse(legacy).success).toBe(true);
    expect(
      ObjectiveSchema.parse({ ...objective(), extra: 'kept' }),
    ).toMatchObject({ extra: 'kept' });
  });

  test('validates deletion tombstones', () => {
    expect(DeletedItemsSchema.parse({})).toEqual({});
    expect(
      DeletedItemsSchema.parse({
        objectives: { gone: '2026-11-01T00:00:00.000Z' },
        keyResults: { 'gone/kr': '2026-11-02T00:00:00.000Z' },
      }),
    ).toEqual({
      objectives: { gone: '2026-11-01T00:00:00.000Z' },
      keyResults: { 'gone/kr': '2026-11-02T00:00:00.000Z' },
    });
    expect(DeletedItemsSchema.safeParse({ objectives: { gone: 1 } }).success).toBe(false);
  });

  test('validates the shared profile and sort options', () => {
    expect(
      UserProfileSchema.safeParse({ name: 'Ada', updatedAt: '2026-11-28' }).success,
    ).toBe(true);
    expect(UserProfileSchema.safeParse({ name: 'Ada' }).success).toBe(false);
    expect(
      UserProfileSchema.parse({ name: 'Ada', updatedAt: '2026-11-28', extra: 1 }),
    ).toMatchObject({ extra: 1 });
    for (const sort of ['updated', 'progress', 'title']) {
      expect(ObjectiveSortSchema.parse(sort)).toBe(sort);
    }
    expect(ObjectiveSortSchema.safeParse('recent').success).toBe(false);
  });

  test('pins the storage version and legacy document shape', () => {
    expect(STORAGE_KEY).toBe('okr-web.state.v1');
    const state = { version: 1, objectives: [objective()] };
    expect(OKRStateSchema.safeParse(state).success).toBe(true);
    expect(OKRStateSchema.safeParse({ ...state, version: 2 }).success).toBe(false);
    expect(
      OKRStateSchema.safeParse({
        ...state,
        deleted: { objectives: { gone: '2026-11-01' } },
        profile: { name: 'Ada', updatedAt: '2026-11-01' },
      }).success,
    ).toBe(true);
    expect(StoredOKRStateSchema.safeParse(state).success).toBe(true);
    const legacy = {
      version: 1,
      objectives: [{ ...objective(), startDate: undefined, endDate: undefined }],
    };
    expect(OKRStateSchema.safeParse(legacy).success).toBe(false);
    expect(StoredOKRStateSchema.safeParse(legacy).success).toBe(true);
  });
});
