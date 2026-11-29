import { describe, expect, test } from '@rstest/core';
import {
  canonicalJson,
  deleteKeyResult,
  deleteObjective,
  mergeStates,
} from './merge';
import type { KeyResult, Objective, OKRState } from './types';

function objective(
  id: string,
  updatedAt: string,
  overrides: Partial<Objective> = {},
): Objective {
  return {
    id,
    title: `Objective ${id}`,
    note: '',
    period: '2026 Q4',
    startDate: '2026-10-01',
    endDate: '2026-12-31',
    keyResults: [],
    createdAt: '2026-10-01T00:00:00.000Z',
    updatedAt,
    ...overrides,
  };
}

function keyResult(
  id: string,
  current: number,
  updatedAt: string,
): KeyResult {
  return {
    id,
    title: `KR ${id}`,
    start: 0,
    target: 100,
    current,
    unit: 'percent',
    weight: 5,
    updatedAt,
  };
}

function state(objectives: Objective[]): OKRState {
  return { version: 1, objectives };
}

describe('mergeStates', () => {
  test('unions objectives and keeps the untouched copy', () => {
    const local = state([objective('a', '2026-11-20T10:00:00.000Z')]);
    const remote = state([objective('b', '2026-11-21T10:00:00.000Z')]);

    const merged = mergeStates(local, remote);
    expect(merged.objectives.map((item) => item.id)).toEqual(['a', 'b']);
  });

  test('newer objective metadata wins while newer key results survive', () => {
    const local = state([
      objective('a', '2026-11-21T10:00:00.000Z', {
        title: 'Newer title',
        keyResults: [keyResult('kr', 10, '2026-11-20T10:00:00.000Z')],
      }),
    ]);
    const remote = state([
      objective('a', '2026-11-20T10:00:00.000Z', {
        title: 'Older title',
        keyResults: [keyResult('kr', 80, '2026-11-22T10:00:00.000Z')],
      }),
    ]);

    const merged = mergeStates(local, remote);
    expect(merged.objectives[0]?.title).toBe('Newer title');
    expect(merged.objectives[0]?.keyResults[0]?.current).toBe(80);
    expect(merged.objectives[0]?.updatedAt).toBe('2026-11-21T10:00:00.000Z');
  });

  test('key results added on either device are kept', () => {
    const local = state([
      objective('a', '2026-11-21T10:00:00.000Z', {
        keyResults: [keyResult('one', 10, '2026-11-21T10:00:00.000Z')],
      }),
    ]);
    const remote = state([
      objective('a', '2026-11-22T10:00:00.000Z', {
        keyResults: [keyResult('two', 20, '2026-11-22T10:00:00.000Z')],
      }),
    ]);

    const merged = mergeStates(local, remote);
    expect(merged.objectives[0]?.keyResults.map((kr) => kr.id)).toEqual([
      'two',
      'one',
    ]);
  });

  test('a deleted objective cannot come back from a stale copy', () => {
    const local = deleteObjective(
      state([objective('a', '2026-11-20T10:00:00.000Z')]),
      'a',
      '2026-11-22T10:00:00.000Z',
    );
    const stale = state([objective('a', '2026-11-20T10:00:00.000Z')]);

    const merged = mergeStates(local, stale);
    expect(merged.objectives).toEqual([]);
    expect(merged.deleted?.objectives?.a).toBe('2026-11-22T10:00:00.000Z');
    expect(mergeStates(stale, local)).toEqual(merged);
  });

  test('a deleted key result cannot come back from a stale copy', () => {
    const original = state([
      objective('a', '2026-11-20T10:00:00.000Z', {
        keyResults: [keyResult('kr', 10, '2026-11-20T10:00:00.000Z')],
      }),
    ]);
    const local = deleteKeyResult(
      original,
      'a',
      'kr',
      '2026-11-22T10:00:00.000Z',
    );

    const merged = mergeStates(local, original);
    expect(merged.objectives[0]?.keyResults).toEqual([]);
    expect(merged.deleted?.keyResults?.['a/kr']).toBe(
      '2026-11-22T10:00:00.000Z',
    );
  });

  test('is commutative and idempotent', () => {
    const local = state([
      objective('a', '2026-11-21T10:00:00.000Z', {
        keyResults: [keyResult('kr', 10, '2026-11-21T10:00:00.000Z')],
      }),
      objective('b', '2026-11-19T10:00:00.000Z'),
    ]);
    const remote = state([
      objective('a', '2026-11-20T10:00:00.000Z', {
        keyResults: [keyResult('kr', 70, '2026-11-22T10:00:00.000Z')],
      }),
      objective('c', '2026-11-23T10:00:00.000Z'),
    ]);

    const forward = mergeStates(local, remote);
    expect(mergeStates(remote, local)).toEqual(forward);
    expect(mergeStates(forward, remote)).toEqual(forward);
    expect(mergeStates(forward, forward)).toEqual(forward);
  });

  test('keeps the newer display name from either side', () => {
    const older = {
      ...state([]),
      profile: { name: 'Ada', updatedAt: '2026-11-01T00:00:00.000Z' },
    };
    const newer = {
      ...state([]),
      profile: { name: 'Grace', updatedAt: '2026-11-02T00:00:00.000Z' },
    };

    expect(mergeStates(older, newer).profile).toEqual(newer.profile);
    expect(mergeStates(newer, older).profile).toEqual(newer.profile);
  });

  test('an empty name clears an older one', () => {
    const named = {
      ...state([]),
      profile: { name: 'Ada', updatedAt: '2026-11-01T00:00:00.000Z' },
    };
    const cleared = {
      ...state([]),
      profile: { name: '', updatedAt: '2026-11-02T00:00:00.000Z' },
    };

    expect(mergeStates(named, cleared).profile).toEqual(cleared.profile);
    expect(mergeStates(cleared, named).profile).toEqual(cleared.profile);
  });

  test('a display name survives when the other copy has none', () => {
    const named = {
      ...state([objective('a', '2026-11-20T10:00:00.000Z')]),
      profile: { name: 'Ada', updatedAt: '2026-11-28T00:00:00.000Z' },
    };
    const unnamed = state([objective('b', '2026-11-21T10:00:00.000Z')]);

    const merged = mergeStates(named, unnamed);
    expect(merged.profile).toEqual(named.profile);
    expect(merged.objectives.map((item) => item.id)).toEqual(['a', 'b']);
    expect(mergeStates(unnamed, named)).toEqual(merged);
  });

  test('ignores object key order when timestamps tie', () => {
    const first = objective('a', '2026-11-21T10:00:00.000Z', {
      title: 'Same',
    });
    const second = {
      updatedAt: first.updatedAt,
      createdAt: first.createdAt,
      keyResults: first.keyResults,
      endDate: first.endDate,
      startDate: first.startDate,
      period: first.period,
      note: first.note,
      title: first.title,
      id: first.id,
    } as Objective;

    expect(canonicalJson(mergeStates(state([first]), state([second])))).toBe(
      canonicalJson(mergeStates(state([second]), state([first]))),
    );
  });
});

describe('merge tie-breaking and tombstones', () => {
  test('breaks objective metadata ties deterministically by content', () => {
    const alpha = objective('a', '2026-11-21T00:00:00.000Z', { title: 'Alpha' });
    const zebra = objective('a', '2026-11-21T00:00:00.000Z', { title: 'Zebra' });

    expect(mergeStates(state([alpha]), state([zebra])).objectives[0]?.title).toBe('Zebra');
    expect(mergeStates(state([zebra]), state([alpha])).objectives[0]?.title).toBe('Zebra');
  });

  test('breaks profile ties deterministically by content', () => {
    const alpha = {
      ...state([]),
      profile: { name: 'Alpha', updatedAt: '2026-11-28T00:00:00.000Z' },
    };
    const zebra = {
      ...state([]),
      profile: { name: 'Zebra', updatedAt: '2026-11-28T00:00:00.000Z' },
    };

    expect(mergeStates(alpha, zebra).profile).toEqual(zebra.profile);
    expect(mergeStates(zebra, alpha).profile).toEqual(zebra.profile);
  });

  test('sorts key results found only on the older side by id', () => {
    const local = state([
      objective('a', '2026-11-22T00:00:00.000Z'),
    ]);
    const remote = state([
      objective('a', '2026-11-20T00:00:00.000Z', {
        keyResults: [
          keyResult('z', 10, '2026-11-20T00:00:00.000Z'),
          keyResult('b', 20, '2026-11-20T00:00:00.000Z'),
        ],
      }),
    ]);
    expect(
      mergeStates(local, remote).objectives[0]?.keyResults.map((item) => item.id),
    ).toEqual(['b', 'z']);
  });

  test('a tombstone on a one-sided objective removes it and its key results', () => {
    const deleted: OKRState = {
      ...state([
        objective('a', '2026-11-20T00:00:00.000Z', {
          keyResults: [{ ...keyResult('kr', 10, '2026-11-20T00:00:00.000Z'), updatedAt: undefined }],
        }),
        objective('b', '2026-11-20T00:00:00.000Z'),
      ]),
      deleted: {
        objectives: { b: '2026-11-22T00:00:00.000Z' },
        keyResults: { 'a/kr': '2026-11-22T00:00:00.000Z' },
      },
    };

    const merged = mergeStates(deleted, state([]));
    expect(merged.objectives.map((item) => item.id)).toEqual(['a']);
    expect(merged.objectives[0]?.keyResults).toEqual([]);
    expect(merged.deleted).toEqual(deleted.deleted);
  });

  test('keeps one copy of duplicate key result ids', () => {
    const duplicated = objective('a', '2026-11-21T00:00:00.000Z', {
      keyResults: [
        keyResult('same', 10, '2026-11-20T00:00:00.000Z'),
        keyResult('same', 90, '2026-11-20T00:00:00.000Z'),
      ],
    });
    const counterpart = state([objective('a', '2026-11-20T00:00:00.000Z')]);
    expect(
      mergeStates(state([duplicated]), counterpart).objectives[0]?.keyResults,
    ).toHaveLength(1);
  });

  test('a newer tombstone removes an objective present on both sides', () => {
    const withTombstone = {
      ...state([objective('a', '2026-11-20T00:00:00.000Z')]),
      deleted: { objectives: { a: '2026-11-22T00:00:00.000Z' } },
    };
    const other = state([objective('a', '2026-11-21T00:00:00.000Z')]);
    expect(mergeStates(withTombstone, other).objectives).toEqual([]);
    expect(mergeStates(other, withTombstone).objectives).toEqual([]);
  });

  test('orders merged objectives by creation date, then id', () => {
    const older = objective('z', '2026-11-20T00:00:00.000Z', {
      createdAt: '2026-10-01T00:00:00.000Z',
    });
    const newer = objective('b', '2026-11-20T00:00:00.000Z', {
      createdAt: '2026-10-05T00:00:00.000Z',
    });
    expect(
      mergeStates(state([newer, older]), state([])).objectives.map((item) => item.id),
    ).toEqual(['z', 'b']);
  });
});

describe('canonicalJson', () => {
  test('sorts nested object keys and keeps array order', () => {
    expect(
      canonicalJson({ b: [{ z: 1, a: 2 }], a: { d: 4, c: 3 } }),
    ).toBe('{"a":{"c":3,"d":4},"b":[{"a":2,"z":1}]}');
  });
});

describe('delete helpers', () => {
  test('deleteObjective removes the objective and records a tombstone', () => {
    const next = deleteObjective(
      state([objective('a', '2026-11-20T10:00:00.000Z')]),
      'a',
      '2026-11-25T10:00:00.000Z',
    );
    expect(next.objectives).toEqual([]);
    expect(next.deleted?.objectives?.a).toBe('2026-11-25T10:00:00.000Z');
  });

  test('deleteKeyResult removes the key result and bumps the objective', () => {
    const next = deleteKeyResult(
      state([
        objective('a', '2026-11-20T10:00:00.000Z', {
          keyResults: [keyResult('kr', 10, '2026-11-20T10:00:00.000Z')],
        }),
      ]),
      'a',
      'kr',
      '2026-11-25T10:00:00.000Z',
    );
    expect(next.objectives[0]?.keyResults).toEqual([]);
    expect(next.objectives[0]?.updatedAt).toBe('2026-11-25T10:00:00.000Z');
    expect(next.deleted?.keyResults?.['a/kr']).toBe('2026-11-25T10:00:00.000Z');
  });
});
