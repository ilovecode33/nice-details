import type { DeletedItems, Objective, OKRState } from "../types";
import type { ObjectiveImportChange, SmartImportPlan, SmartImportSummary } from "./types";

/** Stable identifier for one objective-level change inside a `SmartImportPlan`. */
export function smartImportChangeKey(change: ObjectiveImportChange): string {
  return change.kind === "update"
    ? `update:${change.after.id}`
    : `${change.kind}:${change.objective.id}`;
}

function summarizeSelected(changes: readonly ObjectiveImportChange[]): SmartImportSummary {
  const summary: SmartImportSummary = {
    createdObjectives: 0,
    updatedObjectives: 0,
    deletedObjectives: 0,
    addedKeyResults: 0,
    updatedKeyResults: 0,
    deletedKeyResults: 0,
  };
  for (const change of changes) {
    if (change.kind === "create") {
      summary.createdObjectives += 1;
      summary.addedKeyResults += change.objective.keyResults.length;
    } else if (change.kind === "delete") {
      summary.deletedObjectives += 1;
    } else {
      summary.updatedObjectives += 1;
      for (const kr of change.keyResults) {
        if (kr.kind === "add") summary.addedKeyResults += 1;
        else if (kr.kind === "update") summary.updatedKeyResults += 1;
        else summary.deletedKeyResults += 1;
      }
    }
  }
  return summary;
}

/**
 * Rebuilds a `SmartImportPlan` containing only the changes whose keys are in
 * `selectedKeys`, preserving exact sync tombstones for applied deletions.
 * Returns `null` when nothing is selected.
 */
export function filterSmartImportPlan(
  baseState: OKRState,
  plan: SmartImportPlan,
  selectedKeys: ReadonlySet<string>,
): SmartImportPlan | null {
  const selected = plan.changes.filter((change) => selectedKeys.has(smartImportChangeKey(change)));
  if (selected.length === 0) return null;

  const updated = new Map<string, Objective>();
  const deletedObjectiveIds = new Set<string>();
  const created: Objective[] = [];
  const deletedObjectives: Record<string, string> = {};
  const deletedKeyResults: Record<string, string> = {};

  for (const change of selected) {
    if (change.kind === "create") {
      created.push(change.objective);
    } else if (change.kind === "delete") {
      deletedObjectiveIds.add(change.objective.id);
      const stamp =
        plan.nextState.deleted?.objectives?.[change.objective.id] ?? new Date().toISOString();
      deletedObjectives[change.objective.id] = stamp;
    } else {
      updated.set(change.after.id, change.after);
      for (const krChange of change.keyResults) {
        if (krChange.kind !== "delete") continue;
        const key = `${change.after.id}/${krChange.keyResult.id}`;
        const stamp = plan.nextState.deleted?.keyResults?.[key] ?? change.after.updatedAt;
        deletedKeyResults[key] = stamp;
      }
    }
  }

  const nextObjectives: Objective[] = [
    ...baseState.objectives
      .filter((item) => !deletedObjectiveIds.has(item.id))
      .map((item) => updated.get(item.id) ?? item),
    ...created,
  ];

  const objectivesMap =
    Object.keys(deletedObjectives).length > 0
      ? { ...baseState.deleted?.objectives, ...deletedObjectives }
      : baseState.deleted?.objectives;
  const keyResultsMap =
    Object.keys(deletedKeyResults).length > 0
      ? { ...baseState.deleted?.keyResults, ...deletedKeyResults }
      : baseState.deleted?.keyResults;
  const journalsMap = baseState.deleted?.journals;

  const deleted: DeletedItems | undefined =
    objectivesMap || keyResultsMap || journalsMap
      ? {
          ...(objectivesMap ? { objectives: objectivesMap } : {}),
          ...(keyResultsMap ? { keyResults: keyResultsMap } : {}),
          ...(journalsMap ? { journals: journalsMap } : {}),
        }
      : undefined;

  const { deleted: _prevDeleted, ...restBase } = baseState;
  const nextState: OKRState = {
    ...restBase,
    objectives: nextObjectives,
    ...(deleted ? { deleted } : {}),
  };

  return {
    changes: selected,
    summary: summarizeSelected(selected),
    nextState,
  };
}
