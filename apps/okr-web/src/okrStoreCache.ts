import type { HistoryEntry, OKRState, OnboardingRead, StoredView } from "@ilovecode33/okr-shared";
import { prefetchQuery, type QueryKey } from "@ilovecode33/query";
import { getOkrStorage, type OkrStorage } from "./storage";

export interface OkrStorePayload {
  state: OKRState;
  view: StoredView | null;
  onboarding: OnboardingRead;
  history: HistoryEntry[];
}

const storageIds = new WeakMap<OkrStorage, number>();
let nextStorageId = 1;

export function okrStoreQueryKey(storage?: OkrStorage): QueryKey {
  if (!storage) return ["okr-store", "default"];
  let id = storageIds.get(storage);
  if (id === undefined) {
    id = nextStorageId++;
    storageIds.set(storage, id);
  }
  return ["okr-store", id];
}

export async function readOkrPayload(storage?: OkrStorage): Promise<OkrStorePayload> {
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
