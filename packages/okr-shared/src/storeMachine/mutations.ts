import { collectPeriods } from "../math";
import type { StoredView } from "../syncSchemas";
import type { KeyResult, Objective, ObjectiveSort, OKRState } from "../types";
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

/** Updates one key result timestamp and value inside the matching objective. */
export function patchKeyResultValue(
  state: OKRState,
  objectiveId: string,
  krId: string,
  current: number,
  now: string,
): OKRState {
  return {
    ...state,
    objectives: state.objectives.map((objective) =>
      objective.id === objectiveId
        ? {
            ...objective,
            updatedAt: now,
            keyResults: objective.keyResults.map((kr) =>
              kr.id === krId ? { ...kr, current, updatedAt: now } : kr,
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
        updatedAt: before.updatedAt ?? existing?.updatedAt ?? now,
      };
    }
    return { ...keyResult, updatedAt: now };
  });
  const saved: Objective = { ...next, keyResults };
  return {
    ...state,
    objectives: existing
      ? state.objectives.map((objective) => (objective.id === saved.id ? saved : objective))
      : [...state.objectives, saved],
  };
}
