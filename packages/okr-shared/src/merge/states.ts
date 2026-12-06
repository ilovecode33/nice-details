import type { Objective, OKRState, UserProfile } from "../types";
import { stableCompare } from "./canonical";
import { mergeJournalEntries } from "./journals";
import { mergeObjective, mergeSingleObjective } from "./objectives";
import { mergeDeleted } from "./tombstones";

function mergeProfile(
  local: UserProfile | undefined,
  remote: UserProfile | undefined,
): UserProfile | undefined {
  if (!local) return remote;
  if (!remote) return local;
  if (local.updatedAt !== remote.updatedAt) {
    return remote.updatedAt > local.updatedAt ? remote : local;
  }
  return stableCompare(remote, local) > 0 ? remote : local;
}

/**
 * Merges two copies of the same OKR document deterministically and commutatively.
 *
 * Objectives match by id; metadata and key results resolve per timestamp with
 * canonical ties, and deletions persist via tombstones so older copies never
 * resurrect removed records.
 */
export function mergeStates(local: OKRState, remote: OKRState): OKRState {
  const deleted = mergeDeleted(local.deleted, remote.deleted);
  const remoteById = new Map(remote.objectives.map((item) => [item.id, item]));
  const merged: Objective[] = [];
  const seen = new Set<string>();

  for (const objective of local.objectives) {
    seen.add(objective.id);
    const counterpart = remoteById.get(objective.id);
    const result = counterpart
      ? mergeObjective(objective, counterpart, deleted)
      : mergeSingleObjective(objective, deleted);
    if (result) merged.push(result);
  }
  for (const objective of remote.objectives) {
    if (seen.has(objective.id)) continue;
    const result = mergeSingleObjective(objective, deleted);
    if (result) merged.push(result);
  }

  merged.sort((a, b) => {
    if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });

  const profile = mergeProfile(local.profile, remote.profile);
  const journals = mergeJournalEntries(local.journals, remote.journals, deleted);

  return {
    version: 2,
    objectives: merged,
    ...(journals ? { journals } : {}),
    ...(deleted ? { deleted } : {}),
    ...(profile ? { profile } : {}),
  };
}
