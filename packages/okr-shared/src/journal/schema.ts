import { z } from "zod";
import { toDateOnly, todayIso } from "../period";
import {
  CURRENT_JOURNAL_SCHEMA_VERSION,
  JournalEntrySchema,
  type JournalEntry,
  type JournalEntryReadResult,
  type JournalLink,
} from "./types";

const RawRecordSchema = z.record(z.string(), z.unknown());
const SchemaVersionSchema = z.number().int().min(1);
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Sequential migrations from journal `schemaVersion` N to N + 1.
 * Runs before validation so older shapes can be transformed cleanly.
 */
export const JOURNAL_MIGRATIONS: Record<
  number,
  (raw: Record<string, unknown>) => Record<string, unknown>
> = {};

/** Stable key for deduplicating and filtering `JournalLink` values. */
export function journalLinkKey(link: JournalLink): string {
  return link.type === "objective"
    ? `objective:${link.objectiveId}`
    : `keyResult:${link.objectiveId}/${link.keyResultId}`;
}

/** Deduplicates OKR links while preserving first-seen order. */
export function dedupeJournalLinks(links: ReadonlyArray<JournalLink>): JournalLink[] {
  const seen = new Set<string>();
  const result: JournalLink[] = [];
  for (const link of links) {
    const key = journalLinkKey(link);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(link);
  }
  return result;
}

/** Returns true when an entry was written by a newer journal schema release. */
export function isNewerJournalEntry(entry: Pick<JournalEntry, "schemaVersion">): boolean {
  return entry.schemaVersion > CURRENT_JOURNAL_SCHEMA_VERSION;
}

/** Normalizes a validated v1 journal entry (date fallback and deduplicated links). */
export function normalizeJournalEntry(entry: JournalEntry): JournalEntry {
  const date = ISO_DATE_PATTERN.test(entry.date)
    ? entry.date
    : toDateOnly(entry.createdAt) || todayIso();
  return {
    ...entry,
    date,
    links: dedupeJournalLinks(entry.links),
  };
}

/**
 * Parses and migrates one persisted or synced journal entry.
 * Newer schema versions are preserved untouched as `{ status: "newer" }` so
 * they are never silently downgraded or overwritten.
 */
export function parseJournalEntry(value: unknown): JournalEntryReadResult {
  const raw = RawRecordSchema.safeParse(value);
  if (!raw.success) {
    return { status: "invalid", reason: "Journal entry is not an object" };
  }

  const versionParsed = SchemaVersionSchema.safeParse(raw.data.schemaVersion);
  if (!versionParsed.success) {
    return { status: "invalid", reason: "Journal entry has no schemaVersion" };
  }

  const version = versionParsed.data;
  if (version > CURRENT_JOURNAL_SCHEMA_VERSION) {
    const preserved = JournalEntrySchema.safeParse(raw.data);
    if (!preserved.success) {
      return { status: "invalid", reason: "Newer journal entry is missing base metadata" };
    }
    return { status: "newer", version, entry: preserved.data };
  }

  let current: Record<string, unknown> = raw.data;
  let migrated = false;
  for (let from = version; from < CURRENT_JOURNAL_SCHEMA_VERSION; from += 1) {
    const migrate = JOURNAL_MIGRATIONS[from];
    if (!migrate) {
      return {
        status: "invalid",
        reason: `No migration from journal schema version ${from}`,
      };
    }
    current = migrate(current);
    migrated = true;
  }

  const parsed = JournalEntrySchema.safeParse(current);
  if (!parsed.success) {
    return { status: "invalid", reason: "Journal entry failed validation" };
  }

  return {
    status: "ok",
    entry: normalizeJournalEntry(parsed.data),
    migrated,
  };
}

/** Orders journal entries newest calendar date first, then most recently updated. */
export function sortJournalEntries(entries: ReadonlyArray<JournalEntry>): JournalEntry[] {
  return [...entries].sort((a, b) => {
    if (a.date !== b.date) return a.date > b.date ? -1 : 1;
    if (a.updatedAt !== b.updatedAt) return a.updatedAt > b.updatedAt ? -1 : 1;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}
