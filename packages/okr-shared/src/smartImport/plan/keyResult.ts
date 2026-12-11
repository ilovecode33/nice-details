import { clamp } from "../../math";
import type { KeyResult } from "../../types";
import type { KeyResultFieldChange, SmartImportIssue } from "../types";
import {
  DEFAULT_STEP,
  DEFAULT_WEIGHT,
  readOptionalNumber,
  unwrapNested,
  type PlainRecord,
} from "./records";

export function buildNewKeyResult(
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

export function planKeyResultUpdate(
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
