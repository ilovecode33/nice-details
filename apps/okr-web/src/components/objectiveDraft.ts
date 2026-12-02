import {
  addMonths,
  clamp,
  keyResultProgress,
  formatValue,
  newId,
  quarterLabel,
  todayIso,
  type KeyResult,
  type Objective,
} from "@ilovecode33/okr-shared";

export const LENGTH_VALUES = [1, 2, 3, 6, 12] as const;
export const DEFAULT_STEP = 5;

export interface DraftKR {
  id: string;
  title: string;
  description: string;
  start: string;
  target: string;
  current: string;
  weight: number;
  step: number;
}

export interface Draft {
  id: string;
  title: string;
  note: string;
  startDate: string;
  endDate: string;
  createdAt: string;
  keyResults: DraftKR[];
}

export function blankKr(): DraftKR {
  return {
    id: newId(),
    title: "",
    description: "",
    start: "0",
    target: "100",
    current: "0",
    weight: 5,
    step: DEFAULT_STEP,
  };
}

export function toDraft(objective: Objective | null): Draft {
  if (!objective) {
    const startDate = todayIso();
    return {
      id: newId(),
      title: "",
      note: "",
      startDate,
      endDate: addMonths(startDate, 2),
      createdAt: new Date().toISOString(),
      keyResults: [blankKr()],
    };
  }
  return {
    id: objective.id,
    title: objective.title,
    note: objective.note,
    startDate: objective.startDate,
    endDate: objective.endDate,
    createdAt: objective.createdAt,
    keyResults: objective.keyResults.length
      ? objective.keyResults.map((kr) => ({
          id: kr.id,
          title: kr.title,
          description: kr.description ?? "",
          start: String(kr.start),
          target: String(kr.target),
          current: String(kr.current),
          weight: kr.weight,
          step: kr.step ?? DEFAULT_STEP,
        }))
      : [blankKr()],
  };
}

function numeric(value: string, fallback: number): number {
  const parsed = Number(value);
  return value.trim() !== "" && Number.isFinite(parsed) ? parsed : fallback;
}

/** Returns the quick-length option matching the current dates, if any. */
export function matchedLength(startDate: string, endDate: string): number | undefined {
  if (!startDate || !endDate) return undefined;
  return LENGTH_VALUES.find((months) => addMonths(startDate, months) === endDate);
}

/** Builds normalized values and formatted strings for a collapsed key result summary. */
export function summarizeKr(kr: DraftKR, intlLocale: string) {
  const start = numeric(kr.start, 0);
  const target = numeric(kr.target, 0);
  const current = numeric(kr.current, 0);
  const weight = clamp(Math.round(numeric(String(kr.weight), 5)), 1, 10);
  const percent = Math.round(
    keyResultProgress({
      id: kr.id,
      title: kr.title,
      start,
      target,
      current,
      weight,
    }) * 100,
  );
  return {
    startText: formatValue(start, intlLocale),
    currentText: formatValue(current, intlLocale),
    targetText: formatValue(target, intlLocale),
    weight,
    step: kr.step,
    percent,
  };
}

export type DraftSaveResult =
  | { ok: true; objective: Objective }
  | { ok: false; errorKey: "editor.error.title" | "editor.error.dates" | "editor.error.order" };

/** Validates an editor draft and converts non-empty key results into a normalized Objective. */
export function buildObjectiveFromDraft(draft: Draft): DraftSaveResult {
  const title = draft.title.trim();
  if (!title) return { ok: false, errorKey: "editor.error.title" };
  if (!draft.startDate || !draft.endDate) return { ok: false, errorKey: "editor.error.dates" };
  if (draft.endDate < draft.startDate) return { ok: false, errorKey: "editor.error.order" };

  const keyResults: KeyResult[] = draft.keyResults
    .filter((kr) => kr.title.trim() !== "")
    .map((kr) => {
      const description = kr.description.trim();
      return {
        id: kr.id,
        title: kr.title.trim(),
        ...(description ? { description } : {}),
        start: numeric(kr.start, 0),
        target: numeric(kr.target, 0),
        current: numeric(kr.current, 0),
        weight: clamp(Math.round(numeric(String(kr.weight), 5)), 1, 10),
        step: clamp(Math.round(numeric(String(kr.step), DEFAULT_STEP)), 1, 100),
      };
    });

  return {
    ok: true,
    objective: {
      id: draft.id,
      title,
      note: draft.note.trim(),
      period: quarterLabel(draft.startDate),
      startDate: draft.startDate,
      endDate: draft.endDate,
      keyResults,
      createdAt: draft.createdAt,
      updatedAt: new Date().toISOString(),
    },
  };
}
