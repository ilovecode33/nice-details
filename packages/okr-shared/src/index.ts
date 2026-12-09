export {
  DeletedItemsSchema,
  KeyResultCheckInSchema,
  KeyResultConfidenceSchema,
  KeyResultSchema,
  OKRStateSchema,
  ObjectiveSchema,
  ObjectiveSortSchema,
  STORAGE_KEY,
  StoredOKRStateSchema,
  StoredObjectiveSchema,
  UserProfileSchema,
} from "./types";
export type {
  DeletedItems,
  KeyResult,
  KeyResultCheckIn,
  KeyResultConfidence,
  Objective,
  OKRState,
  ObjectiveSort,
  StoredObjective,
  StoredOKRState,
  UserProfile,
} from "./types";

export {
  clamp,
  collectPeriods,
  formatValue,
  keyResultProgress,
  newId,
  objectiveProgress,
  overallProgress,
  sortObjectives,
} from "./math";

export type { PeriodProgress, PeriodStatus } from "./period";
export {
  addMonths,
  formatQuarterSpan,
  isoWeekLabel,
  objectiveQuarters,
  periodProgress,
  quarterLabel,
  quarterOrder,
  quarterRange,
  quarterSpan,
  toDateOnly,
  todayIso,
} from "./period";

export { normalizeObjective, normalizeState } from "./normalize";
export {
  canonicalJson,
  deleteJournalEntry,
  deleteKeyResult,
  deleteObjective,
  mergeStates,
} from "./merge";
export {
  CURRENT_JOURNAL_SCHEMA_VERSION,
  JOURNAL_MIGRATIONS,
  JournalEntrySchema,
  JournalLinkSchema,
  dedupeJournalLinks,
  isNewerJournalEntry,
  journalLinkKey,
  normalizeJournalEntry,
  parseJournalEntry,
  sortJournalEntries,
} from "./journal";
export type { JournalEntry, JournalEntryReadResult, JournalLink } from "./journal";
export {
  CURRENT_STATE_VERSION,
  StateReadResultSchema,
  isStoredObjective,
  isStoredOKRState,
  parseState,
} from "./schema";
export type { StateReadResult } from "./schema";
export { createSampleState } from "./sample";
export { loadState, saveState } from "./storage";

export {
  ROOM_KEY_BYTES,
  ROOM_KEY_PATTERN,
  EncryptedPayloadSchema,
  RealtimePeerSchema,
  RealtimeStateMetaSchema,
  RealtimeStatusSchema,
  RoomKeySchema,
  StoredSyncRoomSchema,
  StoredViewSchema,
  SyncTargetSchema,
  base64UrlToBytes,
  bytesToBase64Url,
} from "./syncSchemas";
export type {
  RealtimeStateMeta,
  RealtimeStatus,
  StoredSyncRoom,
  StoredView,
  SyncTarget,
} from "./syncSchemas";

export {
  ONBOARDING_VERSION,
  PRIVACY_POLICY_VERSION,
  StoredOnboardingSchema,
  acceptPrivacy,
  needsWelcome,
  parseOnboarding,
} from "./onboarding";
export type { OnboardingRead, StoredOnboarding } from "./onboarding";

export {
  ALL_PERIODS,
  createInitialStoreSnapshot,
  okrStoreMachine,
  reduceOkrStore,
} from "./storeMachine";
export type {
  OkrStoreContext,
  OkrStoreEvent,
  OkrStoreSnapshot,
  OkrStoreStatus,
} from "./storeMachine";

export {
  collectObjectiveBacklinks,
  formatActiveOkrsPrompt,
  selectActiveObjectives,
} from "./aiPrompt";
export type {
  ActiveObjectiveItem,
  ActiveOkrPromptLabels,
  AiPromptMode,
  FormatActiveOkrsOptions,
} from "./aiPrompt";

export {
  extractJsonFromText,
  filterSmartImportPlan,
  planSmartImport,
  smartImportChangeKey,
} from "./smartImport";
export type {
  ExtractJsonResult,
  KeyResultFieldChange,
  KeyResultImportChange,
  ObjectiveFieldChange,
  ObjectiveImportChange,
  PlanSmartImportOptions,
  SmartImportIssue,
  SmartImportIssueCode,
  SmartImportPlan,
  SmartImportPlanResult,
  SmartImportSummary,
} from "./smartImport";

export {
  MAX_KEY_RESULT_CHECK_INS,
  appendKeyResultCheckIn,
  evaluatePace,
  mergeKeyResultCheckIns,
} from "./checkIn";
export type { PaceAssessment, PaceStatus } from "./checkIn";

export { applyQuarterReview, buildQuarterReview, nextQuarterLabel } from "./quarterReview";
export type {
  ApplyQuarterReviewOptions,
  ApplyQuarterReviewResult,
  QuarterReviewItem,
  QuarterReviewSummary,
} from "./quarterReview";

export {
  HISTORY_VERSION,
  HistoryReasonSchema,
  MAX_LOCAL_HISTORY,
  parseHistory,
  pushHistorySnapshot,
} from "./history";
export type { HistoryEntry, HistoryReadResult, HistoryReason, StoredHistory } from "./history";
