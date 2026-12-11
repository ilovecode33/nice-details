import { newId } from "../../math";
import { toDateOnly } from "../../period";
import type { Objective, OKRState } from "../../types";
import { extractJsonFromText } from "../extractJson";
import type {
  ObjectiveImportChange,
  PlanSmartImportOptions,
  SmartImportIssue,
  SmartImportPlanResult,
} from "../types";
import { planCreateOperation } from "./create";
import { normalizeObjectiveAction } from "./normalize";
import { isPlainRecord } from "./records";
import { buildDeletedMap, summarizeChanges } from "./summary";
import { planUpdateOperation } from "./update";

/**
 * Parses LLM-generated JSON text, validates every create/update/delete operation
 * against the current `OKRState`, and returns a structured change preview plus
 * the resulting state ready for user confirmation.
 */
export function planSmartImport(
  state: OKRState,
  rawText: string,
  options: PlanSmartImportOptions = {},
): SmartImportPlanResult {
  const extracted = extractJsonFromText(rawText);
  if (!extracted.ok) {
    return { ok: false, issues: [{ code: extracted.code }] };
  }

  let rawOperations: unknown;
  if (Array.isArray(extracted.value)) {
    rawOperations = extracted.value;
  } else if (isPlainRecord(extracted.value) && Array.isArray(extracted.value.operations)) {
    rawOperations = extracted.value.operations;
  } else {
    return { ok: false, issues: [{ code: "invalidFormat" }] };
  }

  if (!Array.isArray(rawOperations) || rawOperations.length === 0) {
    return { ok: false, issues: [{ code: "emptyOperations" }] };
  }

  const nowDate = options.now ? new Date(options.now) : new Date();
  const nowIso = Number.isNaN(nowDate.getTime()) ? new Date().toISOString() : nowDate.toISOString();
  const today = toDateOnly(options.now ?? nowDate);
  const createId = options.createId ?? newId;

  const issues: SmartImportIssue[] = [];
  const changes: ObjectiveImportChange[] = [];
  const existingById = new Map<string, Objective>(state.objectives.map((item) => [item.id, item]));
  const seenTargets = new Set<string>();
  const updatedObjectives = new Map<string, Objective>();
  const deletedObjectiveIds = new Set<string>();
  const createdObjectives: Objective[] = [];
  const deletedObjectiveStamps: Record<string, string> = {};
  const deletedKeyResultStamps: Record<string, string> = {};

  rawOperations.forEach((rawOp, index) => {
    const operationIndex = index + 1;
    if (!isPlainRecord(rawOp)) {
      issues.push({ code: "invalidOperation", operationIndex });
      return;
    }

    const action = normalizeObjectiveAction(rawOp.action);
    if (!action) {
      issues.push({ code: "unknownAction", operationIndex });
      return;
    }

    if (action === "create") {
      const created = planCreateOperation(rawOp, operationIndex, today, nowIso, createId, issues);
      if (created) {
        createdObjectives.push(created);
        changes.push({ kind: "create", objective: created });
      }
      return;
    }

    const targetId = typeof rawOp.id === "string" ? rawOp.id.trim() : "";
    if (!targetId) {
      issues.push({ code: "missingObjectiveId", operationIndex });
      return;
    }
    if (seenTargets.has(targetId)) {
      issues.push({ code: "duplicateObjectiveTarget", operationIndex, targetId });
      return;
    }
    seenTargets.add(targetId);

    const existing = existingById.get(targetId);
    if (!existing) {
      issues.push({ code: "objectiveNotFound", operationIndex, targetId });
      return;
    }

    if (action === "delete") {
      deletedObjectiveIds.add(targetId);
      deletedObjectiveStamps[targetId] = nowIso;
      changes.push({ kind: "delete", objective: existing });
      return;
    }

    const updated = planUpdateOperation(
      existing,
      rawOp,
      operationIndex,
      nowIso,
      createId,
      issues,
      deletedKeyResultStamps,
    );
    if (updated) {
      updatedObjectives.set(targetId, updated.after);
      changes.push(updated);
    }
  });

  if (issues.length > 0) {
    return { ok: false, issues };
  }

  if (changes.length === 0) {
    return { ok: false, issues: [{ code: "noChanges" }] };
  }

  const nextObjectives: Objective[] = [
    ...state.objectives
      .filter((objective) => !deletedObjectiveIds.has(objective.id))
      .map((objective) => updatedObjectives.get(objective.id) ?? objective),
    ...createdObjectives,
  ];
  const deleted = buildDeletedMap(state.deleted, deletedObjectiveStamps, deletedKeyResultStamps);
  const { deleted: _prevDeleted, ...restState } = state;
  const nextState: OKRState = {
    ...restState,
    objectives: nextObjectives,
    ...(deleted ? { deleted } : {}),
  };

  return {
    ok: true,
    plan: {
      changes,
      summary: summarizeChanges(changes),
      nextState,
    },
  };
}
