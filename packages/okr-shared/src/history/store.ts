import { z } from "zod";
import { newId } from "../math";
import { canonicalJson } from "../merge";
import { parseState } from "../schema";
import type { OKRState } from "../types";

export const HISTORY_VERSION = 1;
export const MAX_LOCAL_HISTORY = 20;

export const HistoryReasonSchema = z.enum([
  "manual",
  "edit",
  "delete",
  "smart_import",
  "quarter_review",
  "restore",
  "reset",
  "sync",
]);
export type HistoryReason = z.infer<typeof HistoryReasonSchema>;

export interface HistoryEntry {
  id: string;
  createdAt: string;
  reason: HistoryReason;
  objectiveCount: number;
  journalCount: number;
  state: OKRState;
}

export interface StoredHistory {
  version: typeof HISTORY_VERSION;
  entries: HistoryEntry[];
}

export type HistoryReadResult =
  | { status: "ok"; entries: HistoryEntry[] }
  | { status: "invalid"; reason: string }
  | { status: "newer"; version: number };

const RawRecordSchema = z.record(z.string(), z.unknown());
const RawEntrySchema = z.object({
  id: z.string().min(1),
  createdAt: z.string().min(1),
  reason: HistoryReasonSchema,
  objectiveCount: z.number().int().min(0).optional(),
  journalCount: z.number().int().min(0).optional(),
  state: z.unknown(),
});

/**
 * Reads a persisted local version history record. Refuses newer versions so an
 * older build never overwrites data written by a newer release.
 */
export function parseHistory(value: unknown): HistoryReadResult {
  if (value === undefined || value === null) {
    return { status: "ok", entries: [] };
  }
  const raw = RawRecordSchema.safeParse(value);
  if (!raw.success) return { status: "invalid", reason: "History is not an object" };
  const version = raw.data.version;
  if (typeof version !== "number" || !Number.isInteger(version) || version < 1) {
    return { status: "invalid", reason: "History has no valid schema version" };
  }
  if (version > HISTORY_VERSION) {
    return { status: "newer", version };
  }
  if (!Array.isArray(raw.data.entries)) {
    return { status: "invalid", reason: "History has no entries list" };
  }

  const entries: HistoryEntry[] = [];
  for (const item of raw.data.entries) {
    const parsedEntry = RawEntrySchema.safeParse(item);
    if (!parsedEntry.success) return { status: "invalid", reason: "History entry is malformed" };
    const parsedState = parseState(parsedEntry.data.state);
    if (parsedState.status === "newer") {
      return { status: "newer", version: parsedState.version };
    }
    if (parsedState.status !== "ok") {
      return { status: "invalid", reason: "History entry state is malformed" };
    }
    entries.push({
      id: parsedEntry.data.id,
      createdAt: parsedEntry.data.createdAt,
      reason: parsedEntry.data.reason,
      objectiveCount: parsedEntry.data.objectiveCount ?? parsedState.state.objectives.length,
      journalCount: parsedEntry.data.journalCount ?? parsedState.state.journals?.length ?? 0,
      state: parsedState.state,
    });
  }

  return { status: "ok", entries: entries.slice(0, MAX_LOCAL_HISTORY) };
}

/**
 * Prepends a local snapshot to the history list (newest first), skipping exact
 * duplicates of the latest entry and capping at `maxEntries` (default 20).
 */
export function pushHistorySnapshot(
  entries: readonly HistoryEntry[],
  {
    state,
    reason,
    now,
    createId = newId,
    maxEntries = MAX_LOCAL_HISTORY,
  }: {
    state: OKRState;
    reason: HistoryReason;
    now?: string;
    createId?: () => string;
    maxEntries?: number;
  },
): HistoryEntry[] {
  const latest = entries[0];
  if (latest && canonicalJson(latest.state) === canonicalJson(state)) {
    return entries.slice(0, maxEntries);
  }
  const snapshot: HistoryEntry = {
    id: createId(),
    createdAt: now ?? new Date().toISOString(),
    reason,
    objectiveCount: state.objectives.length,
    journalCount: state.journals?.length ?? 0,
    state,
  };
  return [snapshot, ...entries].slice(0, maxEntries);
}
