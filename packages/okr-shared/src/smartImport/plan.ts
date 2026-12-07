import { clamp, newId } from "../math";
import { addMonths, quarterLabel, quarterRange, toDateOnly } from "../period";
import type { DeletedItems, KeyResult, Objective, OKRState } from "../types";
import { extractJsonFromText } from "./extractJson";
import type {
  KeyResultFieldChange,
  KeyResultImportChange,
  ObjectiveFieldChange,
  ObjectiveImportChange,
  PlanSmartImportOptions,
  SmartImportIssue,
  SmartImportPlanResult,
  SmartImportSummary,
} from "./types";

const DEFAULT_WEIGHT = 5;
const DEFAULT_STEP = 5;

type PlainRecord = Record<string, unknown>;

function isPlainRecord(value: unknown): value is PlainRecord {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function unwrapNested(record: PlainRecord, nestedKey: string): PlainRecord {
  const nested = record[nestedKey];
  if (!isPlainRecord(nested)) return record;
  return { ...nested, ...record };
}

function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

function readOptionalNumber(
  record: PlainRecord,
  field: string,
  issues: SmartImportIssue[],
  context: { operationIndex: number; keyResultIndex?: number },
): number | undefined {
  const raw = record[field];
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  issues.push({
    code: "invalidNumber",
    operationIndex: context.operationIndex,
    ...(context.keyResultIndex !== undefined ? { keyResultIndex: context.keyResultIndex } : {}),
    field,
  });
  return undefined;
}

function normalizeObjectiveAction(raw: unknown): "create" | "update" | "delete" | null {
  if (typeof raw !== "string") return null;
  const lower = raw.trim().toLowerCase();
  if (lower === "create" || lower === "add") return "create";
  if (lower === "update" || lower === "edit" || lower === "modify") return "update";
  if (lower === "delete" || lower === "remove") return "delete";
  return null;
}

function normalizeKrAction(raw: unknown, hasId: boolean): "add" | "update" | "delete" | null {
  if (raw === undefined || raw === null || raw === "") {
    return hasId ? "update" : "add";
  }
  if (typeof raw !== "string") return null;
  const lower = raw.trim().toLowerCase();
  if (lower === "add" || lower === "create") return "add";
  if (lower === "update" || lower === "edit" || lower === "modify") return "update";
  if (lower === "delete" || lower === "remove") return "delete";
  return null;
}

function buildNewKeyResult(
  raw: PlainRecord,
  operationIndex: number,
  keyResultIndex: number,
  nowIso: string,
  createId: () => string,
  issues: SmartImportIssue[],
): KeyResult | null {
  const data = unwrapNested(raw, "keyResult");
  const title = typeof data.title === "string" ? data.title.trim() : "";
  if (!title) {
    issues.push({
      code: "missingTitle",
      operationIndex,
      keyResultIndex,
      field: "title",
    });
    return null;
  }

  const start = readOptionalNumber(data, "start", issues, { operationIndex, keyResultIndex }) ?? 0;
  const target =
    readOptionalNumber(data, "target", issues, { operationIndex, keyResultIndex }) ?? 100;
  const current =
    readOptionalNumber(data, "current", issues, { operationIndex, keyResultIndex }) ?? start;
  const weightRaw =
    readOptionalNumber(data, "weight", issues, { operationIndex, keyResultIndex }) ??
    DEFAULT_WEIGHT;
  const stepRaw =
    readOptionalNumber(data, "step", issues, { operationIndex, keyResultIndex }) ?? DEFAULT_STEP;

  const description = typeof data.description === "string" ? data.description.trim() : "";

  return {
    id: createId(),
    title,
    ...(description ? { description } : {}),
    start,
    target,
    current,
    weight: clamp(Math.round(weightRaw), 1, 10),
    step: clamp(Math.round(stepRaw), 1, 100),
    updatedAt: nowIso,
  };
}

function resolveCreateDates(
  data: PlainRecord,
  today: string,
  operationIndex: number,
  issues: SmartImportIssue[],
): { startDate: string; endDate: string } | null {
  const hasStart = data.startDate !== undefined && data.startDate !== null && data.startDate !== "";
  const hasEnd = data.endDate !== undefined && data.endDate !== null && data.endDate !== "";

  let startDate: string;
  let endDate: string;

  if (!hasStart && !hasEnd) {
    const fromPeriod = typeof data.period === "string" ? quarterRange(data.period) : null;
    startDate = fromPeriod?.startDate ?? today;
    endDate = fromPeriod?.endDate ?? addMonths(startDate, 2);
    return { startDate, endDate };
  }

  if (hasStart) {
    if (!isValidIsoDate(data.startDate)) {
      issues.push({ code: "invalidDate", operationIndex, field: "startDate" });
      return null;
    }
    startDate = data.startDate;
  } else {
    startDate = today;
  }

  if (hasEnd) {
    if (!isValidIsoDate(data.endDate)) {
      issues.push({ code: "invalidDate", operationIndex, field: "endDate" });
      return null;
    }
    endDate = data.endDate;
  } else {
    endDate = addMonths(startDate, 2);
  }

  if (endDate < startDate) {
    issues.push({ code: "invalidDateOrder", operationIndex });
    return null;
  }

  return { startDate, endDate };
}

function planCreateOperation(
  raw: PlainRecord,
  operationIndex: number,
  today: string,
  nowIso: string,
  createId: () => string,
  issues: SmartImportIssue[],
): Objective | null {
  const data = unwrapNested(raw, "objective");
  const title = typeof data.title === "string" ? data.title.trim() : "";
  if (!title) {
    issues.push({ code: "missingTitle", operationIndex, field: "title" });
    return null;
  }

  const dates = resolveCreateDates(data, today, operationIndex, issues);
  if (!dates) return null;

  const note = typeof data.note === "string" ? data.note.trim() : "";
  const keyResults: KeyResult[] = [];

  if (data.keyResults !== undefined && data.keyResults !== null) {
    if (!Array.isArray(data.keyResults)) {
      issues.push({ code: "invalidKeyResults", operationIndex });
      return null;
    }
    data.keyResults.forEach((item, index) => {
      const keyResultIndex = index + 1;
      if (!isPlainRecord(item)) {
        issues.push({ code: "invalidKeyResults", operationIndex, keyResultIndex });
        return;
      }
      const created = buildNewKeyResult(
        item,
        operationIndex,
        keyResultIndex,
        nowIso,
        createId,
        issues,
      );
      if (created) keyResults.push(created);
    });
  }

  return {
    id: createId(),
    title,
    note,
    period: quarterLabel(dates.startDate),
    startDate: dates.startDate,
    endDate: dates.endDate,
    keyResults,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

function planKeyResultUpdate(
  before: KeyResult,
  raw: PlainRecord,
  operationIndex: number,
  keyResultIndex: number,
  nowIso: string,
  issues: SmartImportIssue[],
): { after: KeyResult; fields: KeyResultFieldChange[] } {
  const data = unwrapNested(raw, "changes");
  const fields: KeyResultFieldChange[] = [];

  let title = before.title;
  if (data.title !== undefined) {
    const nextTitle = typeof data.title === "string" ? data.title.trim() : "";
    if (!nextTitle) {
      issues.push({ code: "missingTitle", operationIndex, keyResultIndex, field: "title" });
    } else if (nextTitle !== before.title) {
      fields.push({ field: "title", before: before.title, after: nextTitle });
      title = nextTitle;
    }
  }

  const prevDescription = (before.description ?? "").trim();
  let description = prevDescription;
  if (data.description !== undefined) {
    const nextDescription =
      data.description === null
        ? ""
        : typeof data.description === "string"
          ? data.description.trim()
          : prevDescription;
    if (nextDescription !== prevDescription) {
      fields.push({ field: "description", before: prevDescription, after: nextDescription });
      description = nextDescription;
    }
  }

  const startInput = readOptionalNumber(data, "start", issues, { operationIndex, keyResultIndex });
  const targetInput = readOptionalNumber(data, "target", issues, {
    operationIndex,
    keyResultIndex,
  });
  const currentInput = readOptionalNumber(data, "current", issues, {
    operationIndex,
    keyResultIndex,
  });
  const weightInput = readOptionalNumber(data, "weight", issues, {
    operationIndex,
    keyResultIndex,
  });
  const stepInput = readOptionalNumber(data, "step", issues, { operationIndex, keyResultIndex });

  const start = startInput ?? before.start;
  if (start !== before.start) fields.push({ field: "start", before: before.start, after: start });

  const target = targetInput ?? before.target;
  if (target !== before.target) {
    fields.push({ field: "target", before: before.target, after: target });
  }

  const current = currentInput ?? before.current;
  if (current !== before.current) {
    fields.push({ field: "current", before: before.current, after: current });
  }

  const weight = weightInput !== undefined ? clamp(Math.round(weightInput), 1, 10) : before.weight;
  if (weight !== before.weight) {
    fields.push({ field: "weight", before: before.weight, after: weight });
  }

  const beforeStep = before.step ?? DEFAULT_STEP;
  const step = stepInput !== undefined ? clamp(Math.round(stepInput), 1, 100) : before.step;
  const effectiveStep = step ?? DEFAULT_STEP;
  if (effectiveStep !== beforeStep) {
    fields.push({ field: "step", before: beforeStep, after: effectiveStep });
  }

  if (fields.length === 0) {
    return { after: before, fields };
  }

  const { description: _prevDesc, ...restBefore } = before;
  const after: KeyResult = {
    ...restBefore,
    title,
    ...(description ? { description } : {}),
    start,
    target,
    current,
    weight,
    ...(step !== undefined ? { step } : {}),
    updatedAt: nowIso,
  };
  return { after, fields };
}

function planUpdateOperation(
  before: Objective,
  raw: PlainRecord,
  operationIndex: number,
  nowIso: string,
  createId: () => string,
  issues: SmartImportIssue[],
  deletedKeyResults: Record<string, string>,
): Extract<ObjectiveImportChange, { kind: "update" }> | null {
  const data = unwrapNested(raw, "changes");
  const fields: ObjectiveFieldChange[] = [];

  let title = before.title;
  if (data.title !== undefined) {
    const nextTitle = typeof data.title === "string" ? data.title.trim() : "";
    if (!nextTitle) {
      issues.push({ code: "missingTitle", operationIndex, field: "title" });
    } else if (nextTitle !== before.title) {
      fields.push({ field: "title", before: before.title, after: nextTitle });
      title = nextTitle;
    }
  }

  let note = before.note;
  if (data.note !== undefined) {
    const nextNote =
      data.note === null ? "" : typeof data.note === "string" ? data.note.trim() : before.note;
    if (nextNote !== before.note) {
      fields.push({ field: "note", before: before.note, after: nextNote });
      note = nextNote;
    }
  }

  let startDate = before.startDate;
  let endDate = before.endDate;
  let dateInvalid = false;
  if (data.startDate !== undefined && data.startDate !== null) {
    if (!isValidIsoDate(data.startDate)) {
      issues.push({ code: "invalidDate", operationIndex, field: "startDate" });
      dateInvalid = true;
    } else {
      startDate = data.startDate;
    }
  }
  if (data.endDate !== undefined && data.endDate !== null) {
    if (!isValidIsoDate(data.endDate)) {
      issues.push({ code: "invalidDate", operationIndex, field: "endDate" });
      dateInvalid = true;
    } else {
      endDate = data.endDate;
    }
  }
  if (!dateInvalid && endDate < startDate) {
    issues.push({ code: "invalidDateOrder", operationIndex });
  } else if (!dateInvalid && (startDate !== before.startDate || endDate !== before.endDate)) {
    fields.push({
      field: "dates",
      beforeStart: before.startDate,
      beforeEnd: before.endDate,
      afterStart: startDate,
      afterEnd: endDate,
    });
  }

  const keyResultChanges: KeyResultImportChange[] = [];
  const nextKeyResultsById = new Map<string, KeyResult>(before.keyResults.map((kr) => [kr.id, kr]));
  const deletedKrIds = new Set<string>();
  const addedKeyResults: KeyResult[] = [];
  const seenKrTargets = new Set<string>();

  if (data.keyResults !== undefined && data.keyResults !== null) {
    if (!Array.isArray(data.keyResults)) {
      issues.push({ code: "invalidKeyResults", operationIndex });
    } else {
      data.keyResults.forEach((rawKr, index) => {
        const keyResultIndex = index + 1;
        if (!isPlainRecord(rawKr)) {
          issues.push({ code: "invalidKeyResults", operationIndex, keyResultIndex });
          return;
        }
        const rawId = typeof rawKr.id === "string" ? rawKr.id.trim() : "";
        const action = normalizeKrAction(rawKr.action, rawId.length > 0);
        if (!action) {
          issues.push({ code: "invalidKeyResultAction", operationIndex, keyResultIndex });
          return;
        }

        if (action === "add") {
          const created = buildNewKeyResult(
            rawKr,
            operationIndex,
            keyResultIndex,
            nowIso,
            createId,
            issues,
          );
          if (created) {
            addedKeyResults.push(created);
            keyResultChanges.push({ kind: "add", keyResult: created });
          }
          return;
        }

        if (!rawId) {
          issues.push({ code: "missingKeyResultId", operationIndex, keyResultIndex });
          return;
        }
        if (seenKrTargets.has(rawId)) {
          issues.push({
            code: "duplicateKeyResultTarget",
            operationIndex,
            keyResultIndex,
            targetId: rawId,
          });
          return;
        }
        seenKrTargets.add(rawId);

        const existingKr = before.keyResults.find((item) => item.id === rawId);
        if (!existingKr) {
          issues.push({
            code: "keyResultNotFound",
            operationIndex,
            keyResultIndex,
            targetId: rawId,
          });
          return;
        }

        if (action === "delete") {
          deletedKrIds.add(rawId);
          deletedKeyResults[`${before.id}/${rawId}`] = nowIso;
          keyResultChanges.push({ kind: "delete", keyResult: existingKr });
          return;
        }

        const updated = planKeyResultUpdate(
          existingKr,
          rawKr,
          operationIndex,
          keyResultIndex,
          nowIso,
          issues,
        );
        if (updated.fields.length > 0) {
          nextKeyResultsById.set(rawId, updated.after);
          keyResultChanges.push({
            kind: "update",
            before: existingKr,
            after: updated.after,
            fields: updated.fields,
          });
        }
      });
    }
  }

  if (fields.length === 0 && keyResultChanges.length === 0) {
    return null;
  }

  const nextKeyResults: KeyResult[] = [
    ...before.keyResults
      .filter((kr) => !deletedKrIds.has(kr.id))
      .map((kr) => nextKeyResultsById.get(kr.id) ?? kr),
    ...addedKeyResults,
  ];

  const after: Objective = {
    ...before,
    title,
    note,
    startDate,
    endDate,
    period: quarterLabel(startDate),
    keyResults: nextKeyResults,
    updatedAt: nowIso,
  };

  return { kind: "update", before, after, fields, keyResults: keyResultChanges };
}

function summarizeChanges(changes: readonly ObjectiveImportChange[]): SmartImportSummary {
  const summary: SmartImportSummary = {
    createdObjectives: 0,
    updatedObjectives: 0,
    deletedObjectives: 0,
    addedKeyResults: 0,
    updatedKeyResults: 0,
    deletedKeyResults: 0,
  };
  for (const change of changes) {
    if (change.kind === "create") {
      summary.createdObjectives += 1;
      summary.addedKeyResults += change.objective.keyResults.length;
    } else if (change.kind === "delete") {
      summary.deletedObjectives += 1;
    } else {
      summary.updatedObjectives += 1;
      for (const krChange of change.keyResults) {
        if (krChange.kind === "add") summary.addedKeyResults += 1;
        else if (krChange.kind === "update") summary.updatedKeyResults += 1;
        else summary.deletedKeyResults += 1;
      }
    }
  }
  return summary;
}

function buildDeletedMap(
  current: DeletedItems | undefined,
  deletedObjectives: Record<string, string>,
  deletedKeyResults: Record<string, string>,
): DeletedItems | undefined {
  const objectives =
    Object.keys(deletedObjectives).length > 0
      ? { ...current?.objectives, ...deletedObjectives }
      : current?.objectives;
  const keyResults =
    Object.keys(deletedKeyResults).length > 0
      ? { ...current?.keyResults, ...deletedKeyResults }
      : current?.keyResults;
  const journals = current?.journals;

  if (!objectives && !keyResults && !journals) return undefined;
  return {
    ...(objectives ? { objectives } : {}),
    ...(keyResults ? { keyResults } : {}),
    ...(journals ? { journals } : {}),
  };
}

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
