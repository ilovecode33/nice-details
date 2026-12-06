import { z } from "zod";

/**
 * Schema version of an individual journal entry document. Bump together with a
 * migration step in `JOURNAL_MIGRATIONS` whenever stored entry fields change
 * meaning, are renamed, or are removed.
 */
export const CURRENT_JOURNAL_SCHEMA_VERSION = 1;

/** Reference from a journal entry to an Objective or one of its Key Results. */
export const JournalLinkSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("objective"),
    objectiveId: z.string(),
  }),
  z.object({
    type: z.literal("keyResult"),
    objectiveId: z.string(),
    keyResultId: z.string(),
  }),
]);
export type JournalLink = z.infer<typeof JournalLinkSchema>;

/** A persisted journal entry with its own schema version and inline OKR links. */
export const JournalEntrySchema = z
  .object({
    schemaVersion: z.number().int().min(1),
    id: z.string(),
    /** Entry calendar date as YYYY-MM-DD. */
    date: z.string(),
    /** Optional short title; empty string when untitled. */
    title: z.string(),
    /** Plain-text snapshot used for previews, search, and backups. */
    body: z.string(),
    /** Serialized editor-core HTML preserving inline reference chips. */
    content: z.string().optional(),
    /** Deduplicated O / KR links referenced by this entry. */
    links: z.array(JournalLinkSchema),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .loose();
export type JournalEntry = z.infer<typeof JournalEntrySchema>;

export type JournalEntryReadResult =
  | { status: "ok"; entry: JournalEntry; migrated: boolean }
  | { status: "invalid"; reason: string }
  /** Written by a newer app release; preserve untouched and display read-only. */
  | { status: "newer"; version: number; entry: JournalEntry };
