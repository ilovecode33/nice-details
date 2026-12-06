import type { DeletedItems, OKRState } from "../types";

export type DeletedKind = keyof DeletedItems;

/** Reads the tombstone timestamp for a deleted objective or key result. */
export function tombstoneTime(
  deleted: DeletedItems | undefined,
  kind: DeletedKind,
  key: string,
): string | undefined {
  return deleted?.[kind]?.[key];
}

function mergeStamps(
  local: Record<string, string> | undefined,
  remote: Record<string, string> | undefined,
): Record<string, string> | undefined {
  if (!local && !remote) return undefined;
  const merged: Record<string, string> = { ...local };
  for (const [key, stamp] of Object.entries(remote ?? {})) {
    const current = merged[key];
    if (!current || stamp > current) merged[key] = stamp;
  }
  return Object.keys(merged).length > 0 ? merged : undefined;
}

/** Combines objective, key-result, and journal tombstone maps, keeping the newest timestamp per id. */
export function mergeDeleted(
  local: DeletedItems | undefined,
  remote: DeletedItems | undefined,
): DeletedItems | undefined {
  const objectives = mergeStamps(local?.objectives, remote?.objectives);
  const keyResults = mergeStamps(local?.keyResults, remote?.keyResults);
  const journals = mergeStamps(local?.journals, remote?.journals);
  if (!objectives && !keyResults && !journals) return undefined;
  return {
    ...(objectives ? { objectives } : {}),
    ...(keyResults ? { keyResults } : {}),
    ...(journals ? { journals } : {}),
  };
}

/** Removes an objective and remembers the deletion for later merges. */
export function deleteObjective(
  state: OKRState,
  objectiveId: string,
  at: string = new Date().toISOString(),
): OKRState {
  const deleted = state.deleted ?? {};
  return {
    ...state,
    objectives: state.objectives.filter((item) => item.id !== objectiveId),
    deleted: {
      ...deleted,
      objectives: { ...deleted.objectives, [objectiveId]: at },
    },
  };
}

/** Removes a key result and remembers the deletion for later merges. */
export function deleteKeyResult(
  state: OKRState,
  objectiveId: string,
  keyResultId: string,
  at: string = new Date().toISOString(),
): OKRState {
  const deleted = state.deleted ?? {};
  return {
    ...state,
    objectives: state.objectives.map((objective) =>
      objective.id === objectiveId
        ? {
            ...objective,
            updatedAt: at,
            keyResults: objective.keyResults.filter((item) => item.id !== keyResultId),
          }
        : objective,
    ),
    deleted: {
      ...deleted,
      keyResults: {
        ...deleted.keyResults,
        [`${objectiveId}/${keyResultId}`]: at,
      },
    },
  };
}

/** Removes a journal entry and remembers the deletion for later merges. */
export function deleteJournalEntry(
  state: OKRState,
  journalId: string,
  at: string = new Date().toISOString(),
): OKRState {
  const deleted = state.deleted ?? {};
  const nextJournals = (state.journals ?? []).filter((item) => item.id !== journalId);
  const { journals: _previous, ...rest } = state;
  return {
    ...rest,
    ...(nextJournals.length > 0 ? { journals: nextJournals } : {}),
    deleted: {
      ...deleted,
      journals: { ...deleted.journals, [journalId]: at },
    },
  };
}
