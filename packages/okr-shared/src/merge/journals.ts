import type { JournalEntry } from "../journal";
import type { DeletedItems } from "../types";
import { stableCompare } from "./canonical";
import { tombstoneTime } from "./tombstones";

function resolveJournalWinner(local: JournalEntry, remote: JournalEntry): JournalEntry {
  if (local.updatedAt !== remote.updatedAt) {
    return remote.updatedAt > local.updatedAt ? remote : local;
  }
  return stableCompare(remote, local) > 0 ? remote : local;
}

/** Drops a single journal entry when a newer tombstone exists. */
export function mergeSingleJournalEntry(
  entry: JournalEntry,
  deleted: DeletedItems | undefined,
): JournalEntry | null {
  const removedAt = tombstoneTime(deleted, "journals", entry.id);
  if (removedAt && removedAt >= entry.updatedAt) return null;
  return entry;
}

/** Merges two copies of the same journal entry deterministically and commutatively. */
export function mergeJournalEntry(
  local: JournalEntry,
  remote: JournalEntry,
  deleted: DeletedItems | undefined,
): JournalEntry | null {
  const winner = resolveJournalWinner(local, remote);
  return mergeSingleJournalEntry(winner, deleted);
}

/** Merges two journal lists by id with tombstone filtering and deterministic ordering. */
export function mergeJournalEntries(
  local: ReadonlyArray<JournalEntry> | undefined,
  remote: ReadonlyArray<JournalEntry> | undefined,
  deleted: DeletedItems | undefined,
): JournalEntry[] | undefined {
  if (!local && !remote) return undefined;
  const localList = local ?? [];
  const remoteList = remote ?? [];
  const remoteById = new Map(remoteList.map((item) => [item.id, item]));
  const merged: JournalEntry[] = [];
  const seen = new Set<string>();

  for (const entry of localList) {
    seen.add(entry.id);
    const counterpart = remoteById.get(entry.id);
    const result = counterpart
      ? mergeJournalEntry(entry, counterpart, deleted)
      : mergeSingleJournalEntry(entry, deleted);
    if (result) merged.push(result);
  }

  for (const entry of remoteList) {
    if (seen.has(entry.id)) continue;
    const result = mergeSingleJournalEntry(entry, deleted);
    if (result) merged.push(result);
  }

  merged.sort((a, b) => {
    if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });

  return merged.length > 0 ? merged : undefined;
}
