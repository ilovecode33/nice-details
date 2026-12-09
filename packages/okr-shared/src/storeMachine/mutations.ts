import { appendKeyResultCheckIn } from "../checkIn";
import {
  CURRENT_JOURNAL_SCHEMA_VERSION,
  dedupeJournalLinks,
  isNewerJournalEntry,
  type JournalEntry,
} from "../journal";
import { collectPeriods } from "../math";
import type { StoredView } from "../syncSchemas";
import type { KeyResult, KeyResultConfidence, Objective, ObjectiveSort, OKRState } from "../types";
import { ALL_PERIODS, type OkrStoreContext } from "./types";

function sameKeyResult(left: KeyResult, right: KeyResult): boolean {
  return (
    left.title === right.title &&
    left.start === right.start &&
    left.target === right.target &&
    left.current === right.current &&
    left.weight === right.weight &&
    (left.description ?? "") === (right.description ?? "")
  );
}

/** Builds a clean loading context preserving only the caller's retry counter. */
export function resetContext(attempt: number): OkrStoreContext {
  return {
    state: null,
    onboarding: { status: "none" },
    period: ALL_PERIODS,
    sort: "updated",
    loadError: null,
    saveError: null,
    attempt,
    stateRevision: 0,
    viewRevision: 0,
  };
}

/** Restores valid persisted view filters, resetting missing periods back to `all`. */
export function resolveViewFilters(
  state: OKRState,
  view: StoredView | null,
): { period: string; sort: ObjectiveSort } {
  const periods = collectPeriods(state.objectives);
  const period =
    view && (view.period === ALL_PERIODS || periods.includes(view.period))
      ? view.period
      : ALL_PERIODS;
  return { period, sort: view?.sort ?? "updated" };
}

/** Updates one key result timestamp, value, and check-in history inside the matching objective. */
export function patchKeyResultValue(
  state: OKRState,
  objectiveId: string,
  krId: string,
  current: number,
  now: string,
  confidence?: KeyResultConfidence,
): OKRState {
  return {
    ...state,
    objectives: state.objectives.map((objective) =>
      objective.id === objectiveId
        ? {
            ...objective,
            updatedAt: now,
            keyResults: objective.keyResults.map((kr) =>
              kr.id === krId
                ? {
                    ...kr,
                    current,
                    checkIns: appendKeyResultCheckIn(kr.checkIns, {
                      at: now,
                      value: current,
                      confidence,
                    }),
                    updatedAt: now,
                  }
                : kr,
            ),
          }
        : objective,
    ),
  };
}

/** Upserts an edited objective while keeping timestamps unchanged on unmodified key results. */
export function mergeEditedObjective(state: OKRState, next: Objective, now: string): OKRState {
  const existing = state.objectives.find((objective) => objective.id === next.id);
  const keyResults = next.keyResults.map((keyResult) => {
    const before = existing?.keyResults.find((item) => item.id === keyResult.id);
    if (before && sameKeyResult(before, keyResult)) {
      return {
        ...keyResult,
        ...(before.checkIns ? { checkIns: before.checkIns } : {}),
        updatedAt: before.updatedAt ?? existing?.updatedAt ?? now,
      };
    }
    const existingCheckIns = keyResult.checkIns ?? before?.checkIns;
    const checkIns =
      before && before.current === keyResult.current
        ? existingCheckIns
        : appendKeyResultCheckIn(existingCheckIns, { at: now, value: keyResult.current });
    return {
      ...keyResult,
      ...(checkIns ? { checkIns } : {}),
      updatedAt: now,
    };
  });
  const saved: Objective = { ...next, keyResults };
  return {
    ...state,
    objectives: existing
      ? state.objectives.map((objective) => (objective.id === saved.id ? saved : objective))
      : [...state.objectives, saved],
  };
}

/** Upserts a journal entry while refusing to overwrite a newer-schema record. */
export function mergeEditedJournalEntry(
  state: OKRState,
  next: JournalEntry,
  now: string,
): OKRState {
  const current = state.journals ?? [];
  const existing = current.find((entry) => entry.id === next.id);
  if (existing && isNewerJournalEntry(existing)) return state;
  if (isNewerJournalEntry(next)) return state;

  const saved: JournalEntry = {
    ...next,
    schemaVersion: CURRENT_JOURNAL_SCHEMA_VERSION,
    links: dedupeJournalLinks(next.links),
    createdAt: existing?.createdAt ?? next.createdAt ?? now,
    updatedAt: now,
  };
  return {
    ...state,
    journals: existing
      ? current.map((entry) => (entry.id === saved.id ? saved : entry))
      : [...current, saved],
  };
}
