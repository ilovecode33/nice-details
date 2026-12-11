import type { DeletedItems } from "../../types";
import type { ObjectiveImportChange, SmartImportSummary } from "../types";

export function summarizeChanges(changes: readonly ObjectiveImportChange[]): SmartImportSummary {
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
      for (const krChange of change.keyResults) {
        if (krChange.kind === "add") summary.addedKeyResults += 1;
        else if (krChange.kind === "update") summary.updatedKeyResults += 1;
        else summary.deletedKeyResults += 1;
      }
    }
  }
  return summary;
}

export function buildDeletedMap(
  current: DeletedItems | undefined,
  deletedObjectives: Record<string, string>,
  deletedKeyResults: Record<string, string>,
): DeletedItems | undefined {
  const objectives =
    Object.keys(deletedObjectives).length > 0
      ? { ...current?.objectives, ...deletedObjectives }
      : current?.objectives;
  const keyResults =
    Object.keys(deletedKeyResults).length > 0
      ? { ...current?.keyResults, ...deletedKeyResults }
      : current?.keyResults;
  const journals = current?.journals;

  if (!objectives && !keyResults && !journals) return undefined;
  return {
    ...(objectives ? { objectives } : {}),
    ...(keyResults ? { keyResults } : {}),
    ...(journals ? { journals } : {}),
  };
}
