import { sortJournalEntries, type JournalEntry } from "../journal";
import type { Objective } from "../types";

/**
 * Returns journal entries (newest first) that reference the given objective
 * directly or via any of its key results.
 */
export function collectObjectiveBacklinks(
  objective: Pick<Objective, "id">,
  journals: readonly JournalEntry[] | undefined,
): JournalEntry[] {
  if (!journals?.length) return [];
  const matching = journals.filter((entry) =>
    entry.links.some((link) => link.objectiveId === objective.id),
  );
  return sortJournalEntries(matching);
}
