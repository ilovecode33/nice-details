export type QueryKey = readonly unknown[];

export type QueryStatus = "idle" | "loading" | "success" | "error";

export interface QuerySnapshot<T = unknown> {
  readonly status: QueryStatus;
  readonly data: T | undefined;
  readonly error: unknown;
  readonly updatedAt: number;
  readonly isValidating: boolean;
}

interface InternalEntry<T = unknown> {
  snapshot: QuerySnapshot<T>;
  inFlight: Promise<T> | null;
  listeners: Set<() => void>;
}

const EMPTY_SNAPSHOT: QuerySnapshot<never> = Object.freeze({
  status: "idle",
  data: undefined,
  error: null,
  updatedAt: 0,
  isValidating: false,
});

const cache = new Map<string, InternalEntry>();

/** Serializes a tuple query key deterministically into a cache map key. */
export function serializeQueryKey(key: QueryKey): string {
  return JSON.stringify(key);
}

function getOrCreateEntry<T>(hashed: string): InternalEntry<T> {
  let entry = cache.get(hashed) as InternalEntry<T> | undefined;
  if (!entry) {
    entry = {
      snapshot: EMPTY_SNAPSHOT as QuerySnapshot<T>,
      inFlight: null,
      listeners: new Set(),
    };
    cache.set(hashed, entry as InternalEntry);
  }
  return entry;
}

function notify(entry: InternalEntry): void {
  for (const listener of entry.listeners) listener();
}

/** Reads the current cached snapshot synchronously (returns an idle snapshot when absent). */
export function getQuerySnapshot<T>(key: QueryKey): QuerySnapshot<T> {
  const entry = cache.get(serializeQueryKey(key)) as InternalEntry<T> | undefined;
  return entry ? entry.snapshot : (EMPTY_SNAPSHOT as QuerySnapshot<T>);
}

/** Subscribes a `useSyncExternalStore` listener to changes for one query key. */
export function subscribeQuery(key: QueryKey, listener: () => void): () => void {
  const hashed = serializeQueryKey(key);
  const entry = getOrCreateEntry(hashed);
  entry.listeners.add(listener);
  return () => {
    entry.listeners.delete(listener);
  };
}

export interface FetchQueryOptions {
  /** Skip fetching when cached data is newer than `staleTime` ms (unless `force` is true). */
  staleTime?: number;
  /** Force a fresh fetch even if cached data is still within `staleTime`. */
  force?: boolean;
}

/**
 * Fetches or revalidates a query key with in-flight deduplication and
 * stale-while-revalidate semantics (existing `data` stays visible while
 * `isValidating` is true).
 */
export function fetchQuery<T>(
  key: QueryKey,
  fetcher: () => Promise<T>,
  { staleTime = 0, force = false }: FetchQueryOptions = {},
): Promise<T> {
  const hashed = serializeQueryKey(key);
  const entry = getOrCreateEntry<T>(hashed);
  const { snapshot } = entry;

  if (!force && snapshot.data !== undefined && Date.now() - snapshot.updatedAt < staleTime) {
    return Promise.resolve(snapshot.data);
  }

  if (entry.inFlight) return entry.inFlight;

  const hasData = snapshot.data !== undefined;
  entry.snapshot = {
    ...snapshot,
    status: hasData ? snapshot.status : "loading",
    error: hasData ? snapshot.error : null,
    isValidating: true,
  };
  notify(entry as InternalEntry);

  let started: Promise<T>;
  try {
    started = Promise.resolve(fetcher());
  } catch (error: unknown) {
    started = Promise.reject(error);
  }

  const promise = started.then(
    (data) => {
      entry.inFlight = null;
      entry.snapshot = {
        status: "success",
        data,
        error: null,
        updatedAt: Date.now(),
        isValidating: false,
      };
      notify(entry as InternalEntry);
      return data;
    },
    (error: unknown) => {
      entry.inFlight = null;
      entry.snapshot = {
        ...entry.snapshot,
        status: entry.snapshot.data !== undefined ? entry.snapshot.status : "error",
        error,
        isValidating: false,
      };
      notify(entry as InternalEntry);
      throw error;
    },
  );

  entry.inFlight = promise;
  return promise;
}

/** Warms the query cache in the background without throwing on failure. */
export function prefetchQuery<T>(
  key: QueryKey,
  fetcher: () => Promise<T>,
  options?: FetchQueryOptions,
): Promise<void> {
  return fetchQuery(key, fetcher, options)
    .then(() => undefined)
    .catch(() => undefined);
}

/** Updates cached query data synchronously (e.g. after a local IndexedDB write). */
export function setQueryData<T>(key: QueryKey, data: T): void {
  const hashed = serializeQueryKey(key);
  const entry = getOrCreateEntry<T>(hashed);
  entry.snapshot = {
    status: "success",
    data,
    error: null,
    updatedAt: Date.now(),
    isValidating: false,
  };
  notify(entry as InternalEntry);
}

/** Marks cached data stale so the next mount or focus revalidates it. */
export function invalidateQuery(key: QueryKey): void {
  const entry = cache.get(serializeQueryKey(key));
  if (!entry) return;
  entry.snapshot = { ...entry.snapshot, updatedAt: 0 };
  notify(entry);
}

/** Clears every cached query entry (used for deterministic test isolation). */
export function clearQueryCache(): void {
  cache.clear();
}
