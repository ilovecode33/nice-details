import { useCallback, useEffect, useMemo, useReducer, useRef } from "react";
import { downloadBlob } from "@ilovecode33/browser-export";
import {
  ALL_PERIODS,
  acceptPrivacy,
  collectPeriods,
  createInitialStoreSnapshot,
  keyResultProgress,
  needsWelcome,
  objectiveQuarters,
  overallProgress,
  periodProgress,
  reduceOkrStore,
  sortObjectives,
  type Objective,
  type ObjectiveSort,
  type OKRState,
  type StoredSyncRoom,
} from "@ilovecode33/okr-shared";
import { createBackup } from "./backup";
import { getOkrStorage, type OkrStorage } from "./storage/storage";

export { ALL_PERIODS };

export interface FocusObjective {
  objective: Objective;
  timing: ReturnType<typeof periodProgress>;
}

/** Connects `okrStoreMachine` to IndexedDB/injected storage and derives view state. */
export function useOkrStore(storage?: OkrStorage) {
  const [{ status, context }, dispatch] = useReducer(
    reduceOkrStore,
    undefined,
    createInitialStoreSnapshot,
  );
  const storageRef = useRef<OkrStorage | null>(storage ?? null);

  const loadStoredRoom = useCallback(async () => {
    return (await storageRef.current?.loadSyncRoom()) ?? null;
  }, []);
  const saveStoredRoom = useCallback(async (room: StoredSyncRoom) => {
    await storageRef.current?.saveSyncRoom(room);
  }, []);
  const clearStoredRoom = useCallback(async () => {
    await storageRef.current?.clearSyncRoom();
  }, []);
  const loadStoredDeviceName = useCallback(async () => {
    return (await storageRef.current?.loadDeviceName()) ?? null;
  }, []);
  const saveStoredDeviceName = useCallback(async (name: string) => {
    await storageRef.current?.saveDeviceName(name);
  }, []);

  useEffect(() => {
    let cancelled = false;
    storageRef.current = storage ?? null;
    dispatch({ type: "loadReset" });

    const pending = storage ? Promise.resolve(storage) : getOkrStorage();
    pending
      .then(async (current) => {
        const [loaded, view, onboarding] = await Promise.all([
          current.load(),
          current.loadView(),
          current.loadOnboarding(),
        ]);
        if (cancelled) return;
        storageRef.current = current;
        dispatch({ type: "loadSucceeded", state: loaded, view, onboarding });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          dispatch({
            type: "loadFailed",
            error: error instanceof Error ? error.message : String(error),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [storage, context.attempt]);

  useEffect(() => {
    if (context.viewRevision === 0 || !storageRef.current) return;
    void storageRef.current.saveView({ period: context.period, sort: context.sort });
  }, [context.viewRevision, context.period, context.sort]);

  useEffect(() => {
    if (context.stateRevision === 0 || !context.state || !storageRef.current) return;
    void storageRef.current.save(context.state).then(
      () => dispatch({ type: "saveSucceeded" }),
      (error: unknown) =>
        dispatch({
          type: "saveFailed",
          error: error instanceof Error ? error.message : String(error),
        }),
    );
  }, [context.stateRevision, context.state]);

  const { state, period, sort, loadError, saveError, onboarding } = context;
  const objectives = useMemo(() => state?.objectives ?? [], [state]);
  const sharedName = state?.profile?.name?.trim() ?? "";
  const periods = useMemo(() => collectPeriods(objectives), [objectives]);
  const visible = useMemo(() => {
    const filtered =
      period === ALL_PERIODS
        ? objectives
        : objectives.filter((item) => objectiveQuarters(item).includes(period));
    return sortObjectives(filtered, sort);
  }, [objectives, period, sort]);
  const focus = useMemo<FocusObjective[]>(
    () =>
      objectives
        .map((objective) => ({
          objective,
          timing: periodProgress(objective.startDate, objective.endDate),
        }))
        .filter((item) => item.timing.status === "active")
        .sort((a, b) => a.timing.daysLeft - b.timing.daysLeft),
    [objectives],
  );

  const progress = state ? Math.round(overallProgress(objectives) * 100) : 0;
  const completedKrs = objectives.reduce(
    (count, item) => count + item.keyResults.filter((kr) => keyResultProgress(kr) >= 1).length,
    0,
  );
  const showWelcome = status === "ready" && needsWelcome(onboarding);

  const setPeriod = useCallback(
    (next: string) => dispatch({ type: "setPeriod", period: next }),
    [],
  );
  const setSort = useCallback(
    (next: ObjectiveSort) => dispatch({ type: "setSort", sort: next }),
    [],
  );
  const replaceState = useCallback(
    (next: OKRState) => dispatch({ type: "replaceState", state: next }),
    [],
  );
  const retryLoad = useCallback(() => dispatch({ type: "retry" }), []);
  const resetToSample = useCallback(() => dispatch({ type: "resetToSample" }), []);
  const removeObjective = useCallback(
    (id: string) => dispatch({ type: "removeObjective", id }),
    [],
  );

  const updateKeyResult = useCallback((objectiveId: string, krId: string, current: number) => {
    dispatch({
      type: "updateKeyResult",
      objectiveId,
      krId,
      current,
      now: new Date().toISOString(),
    });
  }, []);

  const saveObjective = useCallback((objective: Objective) => {
    dispatch({ type: "saveObjective", objective, now: new Date().toISOString() });
  }, []);

  const saveUserName = useCallback(
    (rawName: string): { changed: boolean; normalized: string } => {
      const normalized = rawName.trim().slice(0, 40);
      if (!state || normalized === sharedName) {
        return { changed: false, normalized };
      }
      dispatch({ type: "saveUserName", name: normalized, now: new Date().toISOString() });
      return { changed: true, normalized };
    },
    [state, sharedName],
  );

  const acceptWelcome = useCallback(async () => {
    const record = acceptPrivacy();
    await storageRef.current?.saveOnboarding({
      privacyAcceptedAt: record.privacyAcceptedAt,
      privacyVersion: record.privacyVersion,
    });
    dispatch({ type: "acceptWelcome", record });
  }, []);

  /** Saves every stored value into one zip the user keeps locally. */
  const exportBackup = useCallback(async (appVersion: string): Promise<boolean> => {
    const current = storageRef.current;
    if (!current) return false;
    try {
      const backup = await createBackup(current, { appVersion });
      downloadBlob(backup.fileName, backup.blob);
      return true;
    } catch {
      return false;
    }
  }, []);

  return {
    state,
    replaceState,
    objectives,
    sharedName,
    periods,
    visible,
    focus,
    progress,
    completedKrs,
    period,
    setPeriod,
    sort,
    setSort,
    loadError,
    saveError,
    showWelcome,
    retryLoad,
    acceptWelcome,
    updateKeyResult,
    saveObjective,
    removeObjective,
    saveUserName,
    resetToSample,
    exportBackup,
    loadStoredRoom,
    saveStoredRoom,
    clearStoredRoom,
    loadStoredDeviceName,
    saveStoredDeviceName,
  };
}
