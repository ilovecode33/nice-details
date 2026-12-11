import { quarterLabel } from "../../period";
import type { KeyResult, Objective } from "../../types";
import type {
  KeyResultImportChange,
  ObjectiveFieldChange,
  ObjectiveImportChange,
  SmartImportIssue,
} from "../types";
import { buildNewKeyResult, planKeyResultUpdate } from "./keyResult";
import { normalizeKrAction } from "./normalize";
import { isPlainRecord, isValidIsoDate, unwrapNested, type PlainRecord } from "./records";

export function planUpdateOperation(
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
