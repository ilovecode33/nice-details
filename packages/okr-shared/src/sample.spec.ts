import { describe, expect, test } from '@rstest/core';
import { collectPeriods, objectiveProgress } from './math';
import { quarterRange } from './period';
import { createSampleState } from './sample';

describe('createSampleState', () => {
  test('builds three dated objectives across two periods', () => {
    const state = createSampleState();
    expect(state.version).toBe(1);
    expect(state.objectives.map((item) => item.id)).toEqual([
      'sample-running',
      'sample-reading',
      'sample-mornings',
    ]);
    expect(state.objectives.map((item) => item.period)).toEqual([
      '2026 Q4',
      '2026 Q4',
      '2026 Q3',
    ]);
    expect(collectPeriods(state.objectives)).toEqual(['2026 Q4', '2026 Q3']);
    for (const objective of state.objectives) {
      expect(objective.startDate).toBe(quarterRange(objective.period)?.startDate);
      expect(objective.endDate).toBe(quarterRange(objective.period)?.endDate);
      expect(objective.keyResults.length).toBeGreaterThan(0);
      expect(objectiveProgress(objective)).toBeGreaterThan(0);
      expect(objectiveProgress(objective)).toBeLessThanOrEqual(1);
    }
  });

  test('uses supported units and positive weights', () => {
    const units = createSampleState().objectives.flatMap((item) =>
      item.keyResults.map((kr) => kr.unit),
    );
    expect(new Set(units)).toEqual(new Set(['percent', 'number', 'currency']));
    for (const kr of createSampleState().objectives.flatMap((item) => item.keyResults)) {
      expect(kr.weight).toBeGreaterThan(0);
      expect(kr.updatedAt).toBeUndefined();
    }
  });

  test('returns fresh data on every call', () => {
    const first = createSampleState();
    first.objectives[0]!.title = 'changed';
    first.objectives[0]!.keyResults[0]!.current = 0;

    const second = createSampleState();
    expect(second.objectives[0]?.title).toBe('Build a consistent running habit');
    expect(second.objectives[0]?.keyResults[0]?.current).toBe(68);
  });
});
