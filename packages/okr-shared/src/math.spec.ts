import { afterEach, describe, expect, rs, test } from '@rstest/core';
import {
  clamp,
  collectPeriods,
  formatValue,
  keyResultProgress,
  newId,
  objectiveProgress,
  overallProgress,
  sortObjectives,
} from './math';
import type { KeyResult, Objective } from './types';

function keyResult(overrides: Partial<KeyResult> = {}): KeyResult {
  return {
    id: 'kr',
    title: 'Key result',
    start: 0,
    target: 100,
    current: 50,
    unit: 'percent',
    weight: 1,
    ...overrides,
  };
}

function objective(id: string, overrides: Partial<Objective> = {}): Objective {
  return {
    id,
    title: id,
    note: '',
    period: '2026 Q4',
    startDate: '2026-10-01',
    endDate: '2026-12-31',
    keyResults: [],
    createdAt: '2026-10-01T00:00:00.000Z',
    updatedAt: '2026-10-01T00:00:00.000Z',
    ...overrides,
  };
}

afterEach(() => {
  rs.unstubAllGlobals();
  rs.useRealTimers();
  rs.restoreAllMocks();
});

describe('clamp', () => {
  test('keeps values inside the inclusive range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(0, 0, 10)).toBe(0);
    expect(clamp(10, 0, 10)).toBe(10);
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(12, 0, 10)).toBe(10);
    expect(clamp(5, 7, 7)).toBe(7);
  });

  test('maps non-finite values to the minimum', () => {
    expect(clamp(Number.NaN, 2, 10)).toBe(2);
    expect(clamp(Number.POSITIVE_INFINITY, 2, 10)).toBe(2);
    expect(clamp(Number.NEGATIVE_INFINITY, 2, 10)).toBe(2);
  });
});

describe('keyResultProgress', () => {
  test('scales the current value between start and target', () => {
    expect(keyResultProgress(keyResult())).toBe(0.5);
    expect(keyResultProgress(keyResult({ start: 100, target: 0, current: 50 }))).toBe(0.5);
  });

  test('clamps values outside the span', () => {
    expect(keyResultProgress(keyResult({ current: 150 }))).toBe(1);
    expect(keyResultProgress(keyResult({ current: -20 }))).toBe(0);
  });

  test('treats a zero-length span as done only when the target is reached', () => {
    expect(keyResultProgress(keyResult({ start: 10, target: 10, current: 10 }))).toBe(1);
    expect(keyResultProgress(keyResult({ start: 10, target: 10, current: 9 }))).toBe(0);
  });

  test('returns zero when any input is not finite', () => {
    expect(keyResultProgress(keyResult({ current: Number.NaN }))).toBe(0);
    expect(keyResultProgress(keyResult({ current: Number.POSITIVE_INFINITY }))).toBe(0);
    expect(keyResultProgress(keyResult({ target: Number.NaN }))).toBe(0);
    expect(keyResultProgress(keyResult({ start: Number.NaN }))).toBe(0);
  });
});

describe('objectiveProgress', () => {
  test('returns zero for an objective without key results', () => {
    expect(objectiveProgress(objective('empty'))).toBe(0);
  });

  test('weights each key result by its weight', () => {
    const item = objective('weighted', {
      keyResults: [
        keyResult({ id: 'done', current: 100, weight: 2 }),
        keyResult({ id: 'open', current: 0, weight: 1 }),
      ],
    });
    expect(objectiveProgress(item)).toBeCloseTo(2 / 3);
  });

  test('ignores weights that are not positive and finite', () => {
    const item = objective('invalid-weights', {
      keyResults: [
        keyResult({ id: 'zero', current: 100, weight: 0 }),
        keyResult({ id: 'negative', current: 100, weight: -1 }),
        keyResult({ id: 'nan', current: 100, weight: Number.NaN }),
        keyResult({ id: 'infinite', current: 100, weight: Number.POSITIVE_INFINITY }),
      ],
    });
    expect(objectiveProgress(item)).toBe(0);

    const mixed = objective('mixed', {
      keyResults: [
        keyResult({ id: 'valid', current: 100, weight: 1 }),
        keyResult({ id: 'invalid', current: 0, weight: Number.NaN }),
      ],
    });
    expect(objectiveProgress(mixed)).toBe(1);
  });
});

describe('overallProgress', () => {
  test('averages objective progress', () => {
    expect(overallProgress([])).toBe(0);
    expect(
      overallProgress([
        objective('done', { keyResults: [keyResult({ current: 100 })] }),
        objective('empty'),
      ]),
    ).toBe(0.5);
  });
});

describe('formatValue', () => {
  test('keeps percentages compact and rounds them', () => {
    expect(formatValue('percent', 68)).toBe('68%');
    expect(formatValue('percent', 67.6)).toBe('68%');
    expect(formatValue('percent', Number.NaN)).toBe('0%');
  });

  test('groups numbers with the requested locale', () => {
    expect(formatValue('number', 1200)).toBe('1,200');
    expect(formatValue('number', 1200, 'de-DE')).toBe('1.200');
    expect(formatValue('number', Number.NaN)).toBe('0');
  });

  test('formats currency and reuses formatter caches', () => {
    expect(formatValue('currency', 320)).toBe('$320');
    expect(formatValue('currency', 320)).toBe('$320');
    expect(formatValue('currency', Number.POSITIVE_INFINITY)).toBe('$0');
    expect(formatValue('number', 1200, 'de-DE')).toBe('1.200');
  });
});

describe('sortObjectives', () => {
  test('sorts by progress, title, and recency without mutating the input', () => {
    const slow = objective('slow', {
      title: 'Zebra',
      updatedAt: '2026-10-01T00:00:00.000Z',
      keyResults: [keyResult({ current: 10 })],
    });
    const fast = objective('fast', {
      title: 'Alpha',
      updatedAt: '2026-11-01T00:00:00.000Z',
      keyResults: [keyResult({ current: 90 })],
    });
    const input = [slow, fast];
    const original = [...input];

    expect(sortObjectives(input, 'progress').map((item) => item.id)).toEqual(['fast', 'slow']);
    expect(sortObjectives(input, 'title').map((item) => item.id)).toEqual(['fast', 'slow']);
    expect(sortObjectives(input, 'updated').map((item) => item.id)).toEqual(['fast', 'slow']);
    expect(input).toEqual(original);
  });

  test('orders equal progress values by title and keeps ties stable', () => {
    const first = objective('first', { title: 'Beta' });
    const second = objective('second', { title: 'Alpha' });
    expect(sortObjectives([first, second], 'progress').map((item) => item.id)).toEqual([
      'first',
      'second',
    ]);
    expect(sortObjectives([first, second], 'title').map((item) => item.id)).toEqual([
      'second',
      'first',
    ]);
    expect(sortObjectives([first, second], 'updated')).toHaveLength(2);
  });
});

describe('collectPeriods', () => {
  test('returns unique quarter labels, newest first', () => {
    const base = {
      note: '',
      keyResults: [],
      createdAt: '2026-10-01T00:00:00.000Z',
      updatedAt: '2026-10-01T00:00:00.000Z',
    };
    const periods = collectPeriods([
      { ...base, id: 'a', title: 'A', period: '2026 q4', startDate: '', endDate: '' },
      { ...base, id: 'b', title: 'B', period: '2027 Q1', startDate: '', endDate: '' },
      { ...base, id: 'c', title: 'C', period: '2026 Q4', startDate: '', endDate: '' },
      { ...base, id: 'd', title: 'D', period: 'Autumn', startDate: '', endDate: '' },
    ]);
    expect(periods).toEqual(['2027 Q1', '2026 q4', '2026 Q4']);
  });
});

describe('newId', () => {
  test('prefers crypto.randomUUID', () => {
    const randomUUID = rs.fn().mockReturnValue('uuid-1');
    rs.stubGlobal('crypto', { randomUUID });
    expect(newId()).toBe('uuid-1');
    expect(randomUUID).toHaveBeenCalledTimes(1);
  });

  test('falls back when crypto has no randomUUID', () => {
    rs.useFakeTimers();
    rs.setSystemTime(new Date('2026-11-29T00:00:00.000Z'));
    rs.stubGlobal('crypto', {});
    const random = rs.spyOn(Math, 'random').mockReturnValue(0.123456789);

    const id = newId();
    expect(id).toMatch(/^okr-[0-9a-z]+-[0-9a-z]{8}$/);
    expect(id).toContain(Date.now().toString(36));
    expect(random).toHaveBeenCalledTimes(1);
  });

  test('falls back when crypto is unavailable', () => {
    rs.useFakeTimers();
    rs.setSystemTime(new Date('2026-11-29T00:00:00.000Z'));
    rs.stubGlobal('crypto', undefined);
    rs.spyOn(Math, 'random').mockReturnValue(0.25);

    expect(newId()).toBe(`okr-${Date.now().toString(36)}-${(0.25).toString(36).slice(2, 10)}`);
  });
});
