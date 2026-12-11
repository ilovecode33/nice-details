/**
 * Deterministic PRNG helpers. The gallery order should look randomly shuffled
 * but stay identical across refreshes (no reshuffling on every page load).
 */

/** xorshift32 seeded PRNG — same seed always yields the same sequence. */
export function createRandom(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

/** Stable string hash (FNV-1a) — used to derive a seed from image ids. */
export function hashString(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Fisher–Yates shuffle with a seeded PRNG (deterministic). */
export function seededShuffle<T>(items: readonly T[], seed: number): T[] {
  const result = [...items];
  const rand = createRandom(seed);
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Truly random Fisher–Yates (used only when explicitly reshuffling). */
export function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function shuffleIndices(length: number): number[] {
  return shuffle(Array.from({ length }, (_, i) => i));
}

/**
 * Order items by a stable hash of their `id` mixed with a seed. Unlike a
 * Fisher–Yates reshuffle, adding/removing one item only inserts/removes it —
 * every other item keeps its relative position. This prevents the wall from
 * re-laying-out (flickering) when a single photo is added or removed.
 */
export function stableOrder<T extends { id: string }>(items: readonly T[], seed: number): T[] {
  return [...items].sort((a, b) => {
    const ka = hashString(a.id) ^ seed;
    const kb = hashString(b.id) ^ seed;
    return ka - kb || a.id.localeCompare(b.id);
  });
}
