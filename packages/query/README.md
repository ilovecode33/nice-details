# @ilovecode33/query

Lightweight, zero-dependency SWR (stale-while-revalidate) query cache and React hook for local-first
apps. Prefetched or cached snapshots render synchronously via `useSyncExternalStore` without a
loading flash while revalidating in the background when stale or when the window regains focus.

## API

- `useQuery(key, fetcher, options)` — subscribes to a cached query key and triggers background
  revalidation on mount / focus.
- `prefetchQuery(key, fetcher, options)` — warms the cache ahead of navigation with in-flight
  deduplication.
- `fetchQuery(key, fetcher, options)` — imperatively fetches or revalidates a key.
- `setQueryData(key, data)` — updates cached data synchronously after a local write.
- `invalidateQuery(key)` — marks a cached entry stale.
- `getQuerySnapshot(key)` / `subscribeQuery(key, listener)` / `clearQueryCache()` — low-level
  external store primitives.
