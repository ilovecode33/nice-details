import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import {
  fetchQuery,
  getQuerySnapshot,
  serializeQueryKey,
  subscribeQuery,
  type QueryKey,
} from "./cache";

export interface UseQueryOptions {
  /** Disable automatic fetching while false. Defaults to `true`. */
  enabled?: boolean;
  /** Milliseconds before cached data is considered stale. Defaults to `0` (SWR). */
  staleTime?: number;
  /** Revalidate in the background when the window regains focus. Defaults to `true`. */
  revalidateOnFocus?: boolean;
  /** Revalidate in the background on mount when stale. Defaults to `true`. */
  revalidateOnMount?: boolean;
}

export interface UseQueryResult<T> {
  data: T | undefined;
  error: unknown;
  /** True only when there is no cached data yet and the initial load is in flight. */
  isLoading: boolean;
  /** True whenever a background or initial fetch is currently running. */
  isValidating: boolean;
  /** Forces an immediate revalidation. */
  refetch: () => void;
}

/**
 * Lightweight SWR (stale-while-revalidate) query hook backed by an external
 * cache store. Prefetched or cached data renders synchronously on mount with
 * zero loading flash while revalidating in the background when stale.
 */
export function useQuery<T>(
  key: QueryKey,
  fetcher: () => Promise<T>,
  {
    enabled = true,
    staleTime = 0,
    revalidateOnFocus = true,
    revalidateOnMount = true,
  }: UseQueryOptions = {},
): UseQueryResult<T> {
  const hashed = serializeQueryKey(key);
  const keyRef = useRef(key);
  keyRef.current = key;
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const subscribe = useCallback(
    (listener: () => void) => subscribeQuery(keyRef.current, listener),
    // Re-subscribe only when the serialized key changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hashed],
  );
  const getSnapshot = useCallback(
    () => getQuerySnapshot<T>(keyRef.current),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hashed],
  );

  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    if (!enabled) return;
    const current = getQuerySnapshot<T>(keyRef.current);
    const shouldFetch = current.data === undefined || revalidateOnMount;
    if (!shouldFetch) return;
    void fetchQuery(keyRef.current, () => fetcherRef.current(), { staleTime }).catch(
      () => undefined,
    );
  }, [enabled, hashed, revalidateOnMount, staleTime]);

  useEffect(() => {
    if (!enabled || !revalidateOnFocus || typeof window === "undefined") return;
    const revalidate = () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      void fetchQuery(keyRef.current, () => fetcherRef.current(), { staleTime }).catch(
        () => undefined,
      );
    };
    window.addEventListener("focus", revalidate);
    document.addEventListener("visibilitychange", revalidate);
    return () => {
      window.removeEventListener("focus", revalidate);
      document.removeEventListener("visibilitychange", revalidate);
    };
  }, [enabled, hashed, revalidateOnFocus, staleTime]);

  const refetch = useCallback(() => {
    void fetchQuery(keyRef.current, () => fetcherRef.current(), { force: true }).catch(
      () => undefined,
    );
  }, []);

  const isLoading = enabled && snapshot.data === undefined && snapshot.status !== "error";

  return {
    data: snapshot.data,
    error: snapshot.error,
    isLoading,
    isValidating: snapshot.isValidating,
    refetch,
  };
}
