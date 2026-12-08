import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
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
  pushHistorySnapshot,
  reduceOkrStore,
  selectActiveObjectives,
  sortJournalEntries,
  sortObjectives,
  type HistoryEntry,
  type HistoryReason,
  type JournalEntry,
  type Objective,
  type ObjectiveSort,
  type OKRState,
  type OnboardingRead,
  type StoredSyncRoom,
  type StoredView,
} from "@ilovecode33/okr-shared";
import { createBackup } from "./backup";
import {
  getQuerySnapshot,
  prefetchQuery,
  setQueryData,
  useQuery,
  type QueryKey,
} from "@ilovecode33/query";
import { getOkrStorage, type OkrStorage } from "./storage";

export { ALL_PERIODS };

export interface FocusObjective {
  objective: Objective;
  timing: ReturnType<typeof periodProgress>;
}

interface OkrStorePayload {
  state: OKRState;
  view: StoredView | null;
  onboarding: OnboardingRead;
  history: HistoryEntry[];
}

const storageIds = new WeakMap<OkrStorage, number>();
let nextStorageId = 1;

function okrStoreQueryKey(storage?: OkrStorage): QueryKey {
  if (!storage) return ["okr-store", "default"];
  let id = storageIds.get(storage);
  if (id === undefined) {
    id = nextStorageId++;
    storageIds.set(storage, id);
  }
  return ["okr-store", id];
}

async function readOkrPayload(storage?: OkrStorage): Promise<OkrStorePayload> {
  const current = storage ?? (await getOkrStorage());
  const [state, view, onboarding, history] = await Promise.all([
    current.load(),
    current.loadView(),
    current.loadOnboarding(),
    current.loadHistory ? current.loadHistory() : Promise.resolve([]),
  ]);
  return { state, view, onboarding, history };
}

/**
 * Warms the default IndexedDB OKR snapshot before React finishes mounting so
 * the first render can hydrate synchronously with zero loading spinner.
 */
export function prefetchOkrStore(): Promise<void> {
  return prefetchQuery(["okr-store", "default"], () => readOkrPayload());
}

/** Connects `okrStoreMachine` to IndexedDB via SWR `useQuery` and derives view state. */
export function useOkrStore(storage?: OkrStorage) {
  const queryKey = useMemo(() => okrStoreQueryKey(storage), [storage]);

  const [{ status, context }, dispatch] = useReducer(reduceOkrStore, queryKey, (key) => {
    const initial = createInitialStoreSnapshot();
    const cached = getQuerySnapshot<OkrStorePayload>(key).data;
    if (!cached) return initial;
    return reduceOkrStore(initial, {
      type: "loadSucceeded",
      state: cached.state,
      view: cached.view,
      onboarding: cached.onboarding,
    });
  });

  const storageRef = useRef<OkrStorage | null>(storage ?? null);
  const lastPayloadRef = useRef<OkrStorePayload | null>(
    getQuerySnapshot<OkrStorePayload>(queryKey).data ?? null,
  );
  const prevKeyRef = useRef<QueryKey>(queryKey);
  const [history, setHistory] = useState<HistoryEntry[]>(
    () => getQuerySnapshot<OkrStorePayload>(queryKey).data?.history ?? [],
  );
  const historyRef = useRef(history);
  historyRef.current = history;

  const query = useQuery<OkrStorePayload>(
    queryKey,
    async () => {
      const current = storage ?? (await getOkrStorage());
      storageRef.current = current;
      return readOkrPayload(current);
    },
    {
      staleTime: 0,
      revalidateOnFocus: !storage,
      revalidateOnMount: true,
    },
  );

  // Reset reducer when the caller swaps out the injected storage instance.
  useEffect(() => {
    if (prevKeyRef.current === queryKey) return;
    prevKeyRef.current = queryKey;
    storageRef.current = storage ?? null;
    lastPayloadRef.current = null;
    setHistory([]);
    dispatch({ type: "loadReset" });
  }, [queryKey, storage]);

  // Hydrate or apply SWR background revalidation updates without flashing a spinner.
  useEffect(() => {
    if (!query.data || query.data === lastPayloadRef.current) return;
    lastPayloadRef.current = query.data;
    setHistory(query.data.history);
    dispatch({
      type: "loadSucceeded",
      state: query.data.state,
      view: query.data.view,
      onboarding: query.data.onboarding,
    });
  }, [query.data]);

  useEffect(() => {
    if (!query.error || query.data !== undefined) return;
    dispatch({
      type: "loadFailed",
      error: query.error instanceof Error ? query.error.message : String(query.error),
    });
  }, [query.error, query.data]);

  const loadStoredRoom = useCallback(async () => {
    const current = storageRef.current ?? (await getOkrStorage());
    storageRef.current = current;
    return (await current.loadSyncRoom()) ?? null;
  }, []);
  const saveStoredRoom = useCallback(async (room: StoredSyncRoom) => {
    await storageRef.current?.saveSyncRoom(room);
  }, []);
  const clearStoredRoom = useCallback(async () => {
    await storageRef.current?.clearSyncRoom();
  }, []);
  const loadStoredDeviceName = useCallback(async () => {
    const current = storageRef.current ?? (await getOkrStorage());
    storageRef.current = current;
    return (await current.loadDeviceName()) ?? null;
  }, []);
  const saveStoredDeviceName = useCallback(async (name: string) => {
    await storageRef.current?.saveDeviceName(name);
  }, []);

  useEffect(() => {
    if (context.viewRevision === 0 || !storageRef.current) return;
    const nextView: StoredView = { period: context.period, sort: context.sort };
    void storageRef.current.saveView(nextView);
    if (context.state) {
      const nextPayload: OkrStorePayload = {
        state: context.state,
        view: nextView,
        onboarding: context.onboarding,
        history: historyRef.current,
      };
      lastPayloadRef.current = nextPayload;
      setQueryData(queryKey, nextPayload);
    }
  }, [
    context.viewRevision,
    context.period,
    context.sort,
    context.state,
    context.onboarding,
    queryKey,
  ]);

  useEffect(() => {
    if (context.stateRevision === 0 || !context.state || !storageRef.current) return;
    const nextState = context.state;
    const nextPayload: OkrStorePayload = {
      state: nextState,
      view: { period: context.period, sort: context.sort },
      onboarding: context.onboarding,
      history: historyRef.current,
    };
    lastPayloadRef.current = nextPayload;
    setQueryData(queryKey, nextPayload);
    void storageRef.current.save(nextState).then(
      () => dispatch({ type: "saveSucceeded" }),
      (error: unknown) =>
        dispatch({
          type: "saveFailed",
          error: error instanceof Error ? error.message : String(error),
        }),
    );
  }, [
    context.stateRevision,
    context.state,
    context.period,
    context.sort,
    context.onboarding,
    queryKey,
  ]);

  const { state, period, sort, loadError, saveError, onboarding } = context;
  const objectives = useMemo(() => state?.objectives ?? [], [state]);
  const journals = useMemo(() => sortJournalEntries(state?.journals ?? []), [state]);
  const sharedName = state?.profile?.name?.trim() ?? "";
  const periods = useMemo(() => collectPeriods(objectives), [objectives]);
  const visible = useMemo(() => {
    const filtered =
      period === ALL_PERIODS
        ? objectives
        : objectives.filter((item) => objectiveQuarters(item).includes(period));
    return sortObjectives(filtered, sort);
  }, [objectives, period, sort]);
  const focus = useMemo<FocusObjective[]>(() => selectActiveObjectives(objectives), [objectives]);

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
  const recordHistory = useCallback(
    (reason: HistoryReason, snapshot?: OKRState) => {
      const target = snapshot ?? state;
      if (!target) return;
      const nextEntries = pushHistorySnapshot(historyRef.current, {
        state: target,
        reason,
      });
      if (nextEntries === historyRef.current) return;
      historyRef.current = nextEntries;
      setHistory(nextEntries);
      void storageRef.current?.saveHistory?.(nextEntries);
      if (state) {
        const nextPayload: OkrStorePayload = {
          state,
          view: { period, sort },
          onboarding,
          history: nextEntries,
        };
        lastPayloadRef.current = nextPayload;
        setQueryData(queryKey, nextPayload);
      }
    },
    [onboarding, period, queryKey, sort, state],
  );

  const restoreHistory = useCallback(
    (entry: HistoryEntry) => {
      if (state) recordHistory("restore", state);
      dispatch({ type: "replaceState", state: entry.state });
    },
    [recordHistory, state],
  );

  const retryLoad = useCallback(() => {
    dispatch({ type: "retry" });
    query.refetch();
  }, [query]);
  const resetToSample = useCallback(() => {
    if (state) recordHistory("reset", state);
    dispatch({ type: "resetToSample" });
  }, [recordHistory, state]);
  const removeObjective = useCallback(
    (id: string) => {
      if (state) recordHistory("delete", state);
      dispatch({ type: "removeObjective", id });
    },
    [recordHistory, state],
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

  const saveObjective = useCallback(
    (objective: Objective) => {
      if (state) recordHistory("edit", state);
      dispatch({ type: "saveObjective", objective, now: new Date().toISOString() });
    },
    [recordHistory, state],
  );

  const saveJournalEntry = useCallback((entry: JournalEntry) => {
    dispatch({ type: "saveJournalEntry", entry, now: new Date().toISOString() });
  }, []);

  const removeJournalEntry = useCallback(
    (id: string) => {
      if (state) recordHistory("delete", state);
      dispatch({ type: "removeJournalEntry", id });
    },
    [recordHistory, state],
  );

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
    if (state) {
      const nextPayload: OkrStorePayload = {
        state,
        view: { period, sort },
        onboarding: { status: "ok", value: record },
        history: historyRef.current,
      };
      lastPayloadRef.current = nextPayload;
      setQueryData(queryKey, nextPayload);
    }
    dispatch({ type: "acceptWelcome", record });
  }, [period, queryKey, sort, state]);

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
    history,
    recordHistory,
    restoreHistory,
    objectives,
    journals,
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
    saveJournalEntry,
    removeJournalEntry,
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
