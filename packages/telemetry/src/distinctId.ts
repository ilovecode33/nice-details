const DEFAULT_STORAGE_KEY = "nd.telemetry.distinct_id";

export interface DistinctIdStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

/**
 * Generates an anonymous, cookie-free distinct ID using Web Crypto when
 * available, falling back to a timestamp + random base36 string.
 */
export function createAnonymousDistinctId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `anon_${crypto.randomUUID()}`;
  }
  return `anon_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Returns a persistent, cookie-free anonymous visitor ID stored in
 * `localStorage` so PostHog can compute accurate Unique Visitors (UV) across
 * reloads without cookies or personal data. Falls back to an in-memory ID when
 * storage is unavailable (SSR, Node, or restricted private browsing).
 */
export function getOrCreateAnonymousDistinctId(
  storageKey = DEFAULT_STORAGE_KEY,
  storage?: DistinctIdStorage | null,
): string {
  const store =
    storage !== undefined
      ? storage
      : typeof localStorage !== "undefined"
        ? localStorage
        : undefined;

  if (store) {
    try {
      const existing = store.getItem(storageKey);
      if (existing && existing.length > 0) return existing;
      const created = createAnonymousDistinctId();
      store.setItem(storageKey, created);
      return created;
    } catch {
      // Storage blocked (e.g. private browsing quota); fall through to ephemeral ID.
    }
  }

  return createAnonymousDistinctId();
}
