import { createMachine, type Machine } from "@ilovecode33/state-machine";
import { collectPeriods } from "./math";
import { deleteObjective } from "./merge";
import type { OnboardingRead, StoredOnboarding } from "./onboarding";
import { createSampleState } from "./sample";
import type { StoredView } from "./syncSchemas";
import type { KeyResult, Objective, ObjectiveSort, OKRState } from "./types";

export const ALL_PERIODS = "all";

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

export type OkrStoreStatus = "loading" | "error" | "ready";

export interface OkrStoreContext {
  state: OKRState | null;
  onboarding: OnboardingRead;
  period: string;
  sort: ObjectiveSort;
  loadError: string | null;
  saveError: string | null;
  attempt: number;
  /** Monotonic counters so persistence effects skip initial hydration without refs. */
  stateRevision: number;
  viewRevision: number;
}

export type OkrStoreEvent =
  | { type: "loadReset" }
  | { type: "retry" }
  | {
      type: "loadSucceeded";
      state: OKRState;
      view: StoredView | null;
      onboarding: OnboardingRead;
    }
  | { type: "loadFailed"; error: string }
  | { type: "acceptWelcome"; record: StoredOnboarding }
  | { type: "setPeriod"; period: string }
  | { type: "setSort"; sort: ObjectiveSort }
  | { type: "replaceState"; state: OKRState }
  | { type: "updateKeyResult"; objectiveId: string; krId: string; current: number; now: string }
  | { type: "saveObjective"; objective: Objective; now: string }
  | { type: "removeObjective"; id: string }
  | { type: "saveUserName"; name: string; now: string }
  | { type: "resetToSample" }
  | { type: "saveSucceeded" }
  | { type: "saveFailed"; error: string };

export interface OkrStoreSnapshot {
  status: OkrStoreStatus;
  context: OkrStoreContext;
}

function resetContext(attempt: number): OkrStoreContext {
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

function mergeObjective(state: OKRState, next: Objective, now: string): OKRState {
  const existing = state.objectives.find((objective) => objective.id === next.id);
  // Unchanged key results keep their timestamp, so a concurrent edit on
  // another device still wins the merge for them.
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

const resetTransition = {
  target: "loading" as const,
  action: (context: OkrStoreContext) => resetContext(context.attempt),
};

/**
 * Pure lifecycle & mutation state machine for OKR document storage:
 * - `loading -> ready` hydrates state, onboarding, and validated view filters without bump revisions.
 * - `loading -> error` surfaces storage failures; `error -> loading` retries with incremented attempt.
 * - Mutations in `ready` increment `stateRevision` or `viewRevision` atomically.
 */
export const okrStoreMachine: Machine<OkrStoreStatus, OkrStoreContext, OkrStoreEvent> =
  createMachine<OkrStoreStatus, OkrStoreContext, OkrStoreEvent>({
    initial: "loading",
    context: () => resetContext(0),
    states: {
      loading: {
        on: {
          loadReset: resetTransition,
          loadSucceeded: {
            target: "ready",
            action: (context, event) => {
              const periods = collectPeriods(event.state.objectives);
              const period =
                event.view &&
                (event.view.period === ALL_PERIODS || periods.includes(event.view.period))
                  ? event.view.period
                  : ALL_PERIODS;
              return {
                ...context,
                state: event.state,
                onboarding: event.onboarding,
                period,
                sort: event.view?.sort ?? "updated",
                loadError: null,
                saveError: null,
                stateRevision: 0,
                viewRevision: 0,
              };
            },
          },
          loadFailed: {
            target: "error",
            action: (context, event) => ({
              ...context,
              state: null,
              loadError: event.error,
            }),
          },
        },
      },
      error: {
        on: {
          loadReset: resetTransition,
          retry: {
            target: "loading",
            action: (context) => resetContext(context.attempt + 1),
          },
        },
      },
      ready: {
        on: {
          loadReset: resetTransition,
          acceptWelcome: {
            action: (context, event) => ({
              ...context,
              onboarding: { status: "ok", value: event.record },
            }),
          },
          setPeriod: {
            action: (context, event) => ({
              ...context,
              period: event.period,
              viewRevision: context.viewRevision + 1,
            }),
          },
          setSort: {
            action: (context, event) => ({
              ...context,
              sort: event.sort,
              viewRevision: context.viewRevision + 1,
            }),
          },
          replaceState: {
            action: (context, event) => ({
              ...context,
              state: event.state,
              stateRevision: context.stateRevision + 1,
            }),
          },
          updateKeyResult: {
            guard: (context) => context.state !== null,
            action: (context, event) => {
              const currentState = context.state as OKRState;
              return {
                ...context,
                state: {
                  ...currentState,
                  objectives: currentState.objectives.map((objective) =>
                    objective.id === event.objectiveId
                      ? {
                          ...objective,
                          updatedAt: event.now,
                          keyResults: objective.keyResults.map((kr) =>
                            kr.id === event.krId
                              ? { ...kr, current: event.current, updatedAt: event.now }
                              : kr,
                          ),
                        }
                      : objective,
                  ),
                },
                stateRevision: context.stateRevision + 1,
              };
            },
          },
          saveObjective: {
            guard: (context) => context.state !== null,
            action: (context, event) => ({
              ...context,
              state: mergeObjective(context.state as OKRState, event.objective, event.now),
              stateRevision: context.stateRevision + 1,
            }),
          },
          removeObjective: {
            guard: (context) => context.state !== null,
            action: (context, event) => ({
              ...context,
              state: deleteObjective(context.state as OKRState, event.id),
              stateRevision: context.stateRevision + 1,
            }),
          },
          saveUserName: {
            guard: (context, event) =>
              context.state !== null && (context.state.profile?.name?.trim() ?? "") !== event.name,
            action: (context, event) => ({
              ...context,
              state: {
                ...(context.state as OKRState),
                profile: { name: event.name, updatedAt: event.now },
              },
              stateRevision: context.stateRevision + 1,
            }),
          },
          resetToSample: {
            action: (context) => ({
              ...context,
              state: createSampleState(),
              saveError: null,
              period: ALL_PERIODS,
              sort: "updated",
              stateRevision: context.stateRevision + 1,
              viewRevision: context.viewRevision + 1,
            }),
          },
          saveSucceeded: {
            action: (context) => ({ ...context, saveError: null }),
          },
          saveFailed: {
            action: (context, event) => ({ ...context, saveError: event.error }),
          },
        },
      },
    },
  });

/** Creates the initial snapshot for `useReducer`. */
export function createInitialStoreSnapshot(): OkrStoreSnapshot {
  return {
    status: okrStoreMachine.initial,
    context: okrStoreMachine.createContext(),
  };
}

/** React reducer adapter around `okrStoreMachine`. */
export function reduceOkrStore(snapshot: OkrStoreSnapshot, event: OkrStoreEvent): OkrStoreSnapshot {
  const next = okrStoreMachine.transition(snapshot.status, snapshot.context, event);
  if (next.state === snapshot.status && next.context === snapshot.context) {
    return snapshot;
  }
  return { status: next.state, context: next.context };
}
