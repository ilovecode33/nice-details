import { mergeKeyResultCheckIns } from "../checkIn";
import type { DeletedItems, KeyResult, Objective } from "../types";
import { stableCompare } from "./canonical";
import { tombstoneTime } from "./tombstones";

/** Returns the last edit timestamp of a key result, falling back to its parent objective. */
function keyResultStamp(keyResult: KeyResult, objective: Objective): string {
  return keyResult.updatedAt ?? objective.updatedAt;
}

function metadataWinner(local: Objective, remote: Objective): "local" | "remote" {
  if (local.updatedAt !== remote.updatedAt) {
    return remote.updatedAt > local.updatedAt ? "remote" : "local";
  }
  return stableCompare(remote, local) > 0 ? "remote" : "local";
}

function mergeKeyResults(
  local: Objective,
  remote: Objective,
  winner: "local" | "remote",
  deleted: DeletedItems | undefined,
): KeyResult[] {
  const preferred = winner === "local" ? local : remote;
  const other = winner === "local" ? remote : local;
  const rivals = new Map(other.keyResults.map((item) => [item.id, item]));
  const merged: KeyResult[] = [];
  const seen = new Set<string>();

  function consider(keyResult: KeyResult, owner: Objective, rival: KeyResult | undefined): void {
    if (seen.has(keyResult.id)) return;
    seen.add(keyResult.id);

    let chosen = keyResult;
    let chosenOwner = owner;
    if (rival) {
      const ownStamp = keyResultStamp(keyResult, owner);
      const rivalStamp = keyResultStamp(rival, other);
      if (
        rivalStamp > ownStamp ||
        (rivalStamp === ownStamp && stableCompare(rival, keyResult) > 0)
      ) {
        chosen = rival;
        chosenOwner = other;
      }
    }

    const tombstone = tombstoneTime(deleted, "keyResults", `${chosenOwner.id}/${chosen.id}`);
    if (tombstone && tombstone >= keyResultStamp(chosen, chosenOwner)) return;
    if (rival) {
      const mergedCheckIns = mergeKeyResultCheckIns(keyResult.checkIns, rival.checkIns);
      merged.push(mergedCheckIns ? { ...chosen, checkIns: mergedCheckIns } : chosen);
    } else {
      merged.push(chosen);
    }
  }

  for (const keyResult of preferred.keyResults) {
    consider(keyResult, preferred, rivals.get(keyResult.id));
  }
  const extras = other.keyResults
    .filter((keyResult) => !seen.has(keyResult.id))
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (const keyResult of extras) consider(keyResult, other, undefined);

  return merged;
}

/** Merges two copies of an objective, returning null if a newer deletion tombstone supersedes it. */
export function mergeObjective(
  local: Objective,
  remote: Objective,
  deleted: DeletedItems | undefined,
): Objective | null {
  const winner = metadataWinner(local, remote);
  const chosen = winner === "remote" ? remote : local;
  const updatedAt = local.updatedAt > remote.updatedAt ? local.updatedAt : remote.updatedAt;

  const tombstone = tombstoneTime(deleted, "objectives", chosen.id);
  if (tombstone && tombstone >= updatedAt) return null;

  return {
    ...chosen,
    createdAt: local.createdAt < remote.createdAt ? local.createdAt : remote.createdAt,
    updatedAt,
    keyResults: mergeKeyResults(local, remote, winner, deleted),
  };
}

/** Filters an unpaired objective and its key results against deletion tombstones. */
export function mergeSingleObjective(
  objective: Objective,
  deleted: DeletedItems | undefined,
): Objective | null {
  const tombstone = tombstoneTime(deleted, "objectives", objective.id);
  if (tombstone && tombstone >= objective.updatedAt) return null;

  const keyResults = objective.keyResults.filter((keyResult) => {
    const krTombstone = tombstoneTime(deleted, "keyResults", `${objective.id}/${keyResult.id}`);
    return !(krTombstone && krTombstone >= keyResultStamp(keyResult, objective));
  });
  return { ...objective, keyResults };
}
