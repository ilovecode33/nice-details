import { z } from "zod";
import { JournalEntrySchema } from "./journal";

/** Self-reported confidence level recorded alongside a key result check-in. */
export const KeyResultConfidenceSchema = z.enum(["on_track", "at_risk", "off_track"]);
export type KeyResultConfidence = z.infer<typeof KeyResultConfidenceSchema>;

/** Historical progress snapshot recorded when a key result's value changes. */
export const KeyResultCheckInSchema = z.object({
  /** ISO 8601 timestamp when the check-in was recorded. */
  at: z.string(),
  /** Key result current value at that point in time. */
  value: z.number(),
  /** Optional confidence indicator. */
  confidence: KeyResultConfidenceSchema.optional(),
});
export type KeyResultCheckIn = z.infer<typeof KeyResultCheckInSchema>;

/** A measurable result that contributes to an objective. Values are plain
 * numbers; write any unit (%, $, days) in the title. State version 2 removed
 * the old `unit` field. */
export const KeyResultSchema = z
  .object({
    id: z.string(),
    title: z.string(),
    /** Optional free text: how the value is measured or what counts. */
    description: z.string().optional(),
    start: z.number(),
    target: z.number(),
    current: z.number(),
    /** Relative importance inside the objective, from 1 to 10. */
    weight: z.number(),
    /** Increment for the progress controls; older records without it use 5. */
    step: z.number().optional(),
    /** Optional chronological progress check-ins for trend and pace diagnostics. */
    checkIns: z.array(KeyResultCheckInSchema).optional(),
    /** Last local edit, used to merge concurrent changes; older data falls back to the objective. */
    updatedAt: z.string().optional(),
  })
  .loose();
export type KeyResult = z.infer<typeof KeyResultSchema>;

/** A goal for a period, made up of zero or more key results. */
export const ObjectiveSchema = z
  .object({
    id: z.string(),
    title: z.string(),
    note: z.string(),
    /** First quarter of the window, for example "2026 Q4". Derived from the dates. */
    period: z.string(),
    /** First day of the objective, as YYYY-MM-DD. */
    startDate: z.string(),
    /** Last day of the objective, as YYYY-MM-DD. */
    endDate: z.string(),
    keyResults: z.array(KeyResultSchema),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .loose();
export type Objective = z.infer<typeof ObjectiveSchema>;

/** Deleted ids and when they were deleted, so a stale device cannot revive them. */
export const DeletedItemsSchema = z.object({
  /** Objective id to deletion time (ISO 8601). */
  objectives: z.record(z.string(), z.string()).optional(),
  /** `${objectiveId}/${keyResultId}` to deletion time (ISO 8601). */
  keyResults: z.record(z.string(), z.string()).optional(),
  /** Journal entry id to deletion time (ISO 8601). */
  journals: z.record(z.string(), z.string()).optional(),
});
export type DeletedItems = z.infer<typeof DeletedItemsSchema>;

/** Display name shared by every device in a room. */
export const UserProfileSchema = z
  .object({
    /** Trimmed display name; empty means the name was cleared. */
    name: z.string(),
    /** Last edit, used to merge concurrent name changes. */
    updatedAt: z.string(),
  })
  .loose();
export type UserProfile = z.infer<typeof UserProfileSchema>;

/** State persisted by the app and exchanged over a sync room. */
export const OKRStateSchema = z
  .object({
    version: z.literal(2),
    objectives: z.array(ObjectiveSchema),
    journals: z.array(JournalEntrySchema).optional(),
    deleted: DeletedItemsSchema.optional(),
    profile: UserProfileSchema.optional(),
  })
  .loose();
export type OKRState = z.infer<typeof OKRStateSchema>;

/** Supported objective orderings. */
export const ObjectiveSortSchema = z.enum(["updated", "progress", "title"]);
export type ObjectiveSort = z.infer<typeof ObjectiveSortSchema>;

/** Storage shape that may predate startDate/endDate. */
export const StoredObjectiveSchema = ObjectiveSchema.extend({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
}).loose();
export type StoredObjective = z.infer<typeof StoredObjectiveSchema>;

/** Persisted state that may still need date normalization. */
export const StoredOKRStateSchema = z
  .object({
    version: z.literal(2),
    objectives: z.array(StoredObjectiveSchema),
    journals: z.array(JournalEntrySchema).optional(),
    deleted: DeletedItemsSchema.optional(),
    profile: UserProfileSchema.optional(),
  })
  .loose();
export type StoredOKRState = z.infer<typeof StoredOKRStateSchema>;

/** localStorage key used by the legacy adapter. */
export const STORAGE_KEY = "okr-web.state.v1";
