import { describe, expect, test } from '@rstest/core';
import * as api from './index';

/** The package has a single public entry; every supported helper must stay exported. */
describe('public entry', () => {
  test('exports the state schemas and types', () => {
    for (const name of [
      'DeletedItemsSchema',
      'KRUnitSchema',
      'KeyResultSchema',
      'OKRStateSchema',
      'ObjectiveSchema',
      'ObjectiveSortSchema',
      'StateReadResultSchema',
      'StoredOKRStateSchema',
      'StoredObjectiveSchema',
      'UserProfileSchema',
      'STORAGE_KEY',
      'CURRENT_STATE_VERSION',
    ]) {
      expect(api, name).toHaveProperty(name);
    }
  });

  test('exports every helper used by consumers', () => {
    for (const name of [
      'addMonths',
      'canonicalJson',
      'clamp',
      'collectPeriods',
      'createSampleState',
      'deleteKeyResult',
      'deleteObjective',
      'formatQuarterSpan',
      'formatValue',
      'isStoredObjective',
      'isStoredOKRState',
      'keyResultProgress',
      'loadState',
      'mergeStates',
      'newId',
      'normalizeObjective',
      'normalizeState',
      'objectiveProgress',
      'objectiveQuarters',
      'overallProgress',
      'parseState',
      'periodProgress',
      'quarterLabel',
      'quarterOrder',
      'quarterRange',
      'quarterSpan',
      'saveState',
      'sortObjectives',
      'toDateOnly',
      'todayIso',
    ]) {
      expect(api, name).toHaveProperty(name);
    }
  });
});
