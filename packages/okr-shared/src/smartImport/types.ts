import type { KeyResult, Objective, OKRState } from "../types";

/** Machine-readable validation error codes emitted by `planSmartImport`. */
export type SmartImportIssueCode =
  | "empty"
  | "invalidJson"
  | "invalidFormat"
  | "emptyOperations"
  | "invalidOperation"
  | "unknownAction"
  | "missingObjectiveId"
  | "objectiveNotFound"
  | "duplicateObjectiveTarget"
  | "missingTitle"
  | "invalidDate"
  | "invalidDateOrder"
  | "invalidKeyResults"
  | "invalidKeyResultAction"
  | "missingKeyResultId"
  | "keyResultNotFound"
  | "duplicateKeyResultTarget"
  | "invalidNumber"
  | "noChanges";

/** One validation diagnostic with optional 1-based indexes and target metadata. */
export interface SmartImportIssue {
  code: SmartImportIssueCode;
  operationIndex?: number;
  keyResultIndex?: number;
  targetId?: string;
  field?: string;
}

/** Single field-level diff on a key result. */
export type KeyResultFieldChange =
  | { field: "title"; before: string; after: string }
  | { field: "description"; before: string; after: string }
  | { field: "start"; before: number; after: number }
  | { field: "target"; before: number; after: number }
  | { field: "current"; before: number; after: number }
  | { field: "weight"; before: number; after: number }
  | { field: "step"; before: number; after: number };

/** Planned key result change inside an objective update. */
export type KeyResultImportChange =
  | { kind: "add"; keyResult: KeyResult }
  | { kind: "update"; before: KeyResult; after: KeyResult; fields: KeyResultFieldChange[] }
  | { kind: "delete"; keyResult: KeyResult };

/** Single field-level diff on an objective. */
export type ObjectiveFieldChange =
  | { field: "title"; before: string; after: string }
  | { field: "note"; before: string; after: string }
  | {
      field: "dates";
      beforeStart: string;
      beforeEnd: string;
      afterStart: string;
      afterEnd: string;
    };

/** Planned objective-level change shown in the import preview. */
export type ObjectiveImportChange =
  | { kind: "create"; objective: Objective }
  | {
      kind: "update";
      before: Objective;
      after: Objective;
      fields: ObjectiveFieldChange[];
      keyResults: KeyResultImportChange[];
    }
  | { kind: "delete"; objective: Objective };

/** Aggregate counts for a valid smart import plan. */
export interface SmartImportSummary {
  createdObjectives: number;
  updatedObjectives: number;
  deletedObjectives: number;
  addedKeyResults: number;
  updatedKeyResults: number;
  deletedKeyResults: number;
}

/** Validated preview and resulting state ready for user confirmation. */
export interface SmartImportPlan {
  changes: ObjectiveImportChange[];
  summary: SmartImportSummary;
  nextState: OKRState;
}

/** Result of parsing and planning a smart import text payload. */
export type SmartImportPlanResult =
  | { ok: true; plan: SmartImportPlan }
  | { ok: false; issues: SmartImportIssue[] };

/** Optional deterministic overrides for `planSmartImport`. */
export interface PlanSmartImportOptions {
  now?: Date | string;
  createId?: () => string;
}
