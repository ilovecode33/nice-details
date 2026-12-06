export { CURRENT_JOURNAL_SCHEMA_VERSION, JournalEntrySchema, JournalLinkSchema } from "./types";
export type { JournalEntry, JournalEntryReadResult, JournalLink } from "./types";
export {
  JOURNAL_MIGRATIONS,
  dedupeJournalLinks,
  isNewerJournalEntry,
  journalLinkKey,
  normalizeJournalEntry,
  parseJournalEntry,
  sortJournalEntries,
} from "./schema";
