import type { Persistence } from "@ilovecode33/persistence";
import { STORAGE_KEY, parseState, type OKRState } from "@ilovecode33/okr-shared";
import { LEGACY_USER_NAME_KEY, OKR_KEY } from "./types";

/**
 * Moves pre-IndexedDB data from localStorage into IndexedDB once. The legacy
 * key is left untouched when the value cannot be read, so nothing is lost.
 */
export function migrateLegacyState(): OKRState | null {
  try {
    const storage = globalThis.localStorage;
    const raw = storage?.getItem(STORAGE_KEY);
    if (raw === null || raw === undefined) return null;
    const result = parseState(JSON.parse(raw));
    if (result.status !== "ok") return null;
    storage.removeItem(STORAGE_KEY);
    return result.state;
  } catch {
    return null;
  }
}

/**
 * Migrates the single-device display name key into `state.profile` once on read.
 * Non-string values stay untouched for inspection.
 */
export async function foldLegacyUserName(
  kv: ReturnType<Persistence["kv"]>,
  state: OKRState,
): Promise<OKRState> {
  const raw = await kv.get(LEGACY_USER_NAME_KEY);
  if (typeof raw !== "string") return state;
  const name = raw.trim().slice(0, 40);
  if (!name || state.profile) {
    await kv.delete(LEGACY_USER_NAME_KEY);
    return state;
  }
  const next: OKRState = {
    ...state,
    profile: { name, updatedAt: new Date().toISOString() },
  };
  await kv.set(OKR_KEY, next);
  await kv.delete(LEGACY_USER_NAME_KEY);
  return next;
}
