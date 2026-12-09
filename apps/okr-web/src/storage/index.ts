import { openPersistence } from "@ilovecode33/persistence";
import {
  HISTORY_VERSION,
  ONBOARDING_VERSION,
  createSampleState,
  parseHistory,
  parseOnboarding,
  parseState,
  type HistoryEntry,
  type OKRState,
} from "@ilovecode33/okr-shared";
import { foldLegacyUserName, migrateLegacyState } from "./migrations";
import {
  DEVICE_NAME_KEY,
  DeviceNameSchema,
  HISTORY_BACKUP_KEY,
  HISTORY_KEY,
  OKR_BACKUP_KEY,
  OKR_DATABASE,
  OKR_DATABASE_VERSION,
  OKR_KEY,
  OKR_STORE,
  ONBOARDING_BACKUP_KEY,
  ONBOARDING_KEY,
  SYNC_ROOM_KEY,
  SYNC_ROOM_VERSION,
  StoredSyncRoomRecordSchema,
  StoredSyncRoomSchema,
  StoredViewRecordSchema,
  StoredViewSchema,
  VIEW_KEY,
  VIEW_VERSION,
  type OkrStorage,
  type StoredSyncRoom,
  type StoredView,
} from "./types";

export {
  OKR_DATABASE,
  OKR_DATABASE_VERSION,
  OKR_STORE,
  StoredSyncRoomSchema,
  StoredViewSchema,
  type OkrStorage,
  type StoredSyncRoom,
  type StoredView,
};

/** Opens a local IndexedDB store with versioned migration, backup, and safe fallback. */
export async function openOkrStorage(name = OKR_DATABASE): Promise<OkrStorage> {
  const db = await openPersistence({
    name,
    version: OKR_DATABASE_VERSION,
    stores: { [OKR_STORE]: { type: "kv" } },
  });
  const kv = db.kv<unknown>(OKR_STORE);

  async function loadPrimaryState(): Promise<OKRState> {
    const raw = await kv.get(OKR_KEY);
    if (raw !== undefined) {
      const parsed = parseState(raw);
      if (parsed.status === "ok") {
        if (parsed.migrated) await kv.set(OKR_KEY, parsed.state);
        return parsed.state;
      }
      if (parsed.status === "newer") {
        // Never overwrite data written by a newer app version.
        throw new Error(
          `Your saved OKRs use a newer format (version ${parsed.version}). Update the app to open them.`,
        );
      }
      // Keep the unreadable value for recovery, then start from sample data.
      await kv.set(OKR_BACKUP_KEY, raw);
      const sample = createSampleState();
      await kv.set(OKR_KEY, sample);
      return sample;
    }

    const migrated = migrateLegacyState();
    if (migrated) {
      await kv.set(OKR_KEY, migrated);
      return migrated;
    }

    const sample = createSampleState();
    await kv.set(OKR_KEY, sample);
    return sample;
  }

  return {
    async load() {
      return foldLegacyUserName(kv, await loadPrimaryState());
    },
    save: (state) => kv.set(OKR_KEY, state),
    async loadView() {
      const parsed = StoredViewRecordSchema.safeParse(await kv.get(VIEW_KEY));
      if (!parsed.success) return null;
      return { period: parsed.data.period, sort: parsed.data.sort };
    },
    saveView: (view) => kv.set(VIEW_KEY, { version: VIEW_VERSION, ...view }),
    async loadSyncRoom() {
      const parsed = StoredSyncRoomRecordSchema.safeParse(await kv.get(SYNC_ROOM_KEY));
      if (!parsed.success) return null;
      return {
        room: parsed.data.room,
        role: parsed.data.role,
        key: parsed.data.key,
      };
    },
    saveSyncRoom: (room) => kv.set(SYNC_ROOM_KEY, { version: SYNC_ROOM_VERSION, ...room }),
    clearSyncRoom: () => kv.delete(SYNC_ROOM_KEY),
    async loadDeviceName() {
      const parsed = DeviceNameSchema.safeParse(await kv.get(DEVICE_NAME_KEY));
      return parsed.success ? parsed.data : null;
    },
    saveDeviceName: (name) => kv.set(DEVICE_NAME_KEY, name.trim().slice(0, 40)),
    async loadOnboarding() {
      const raw = await kv.get(ONBOARDING_KEY);
      const result = parseOnboarding(raw);
      if (result.status === "none" && raw !== undefined && raw !== null) {
        // Keep the unreadable value for recovery; never silently reset it.
        await kv.set(ONBOARDING_BACKUP_KEY, raw);
      }
      return result;
    },
    async saveOnboarding(onboarding) {
      const current = parseOnboarding(await kv.get(ONBOARDING_KEY));
      if (current.status === "newer") return; // never overwrite newer-format data
      await kv.set(ONBOARDING_KEY, { version: ONBOARDING_VERSION, ...onboarding });
    },
    async loadHistory(): Promise<HistoryEntry[]> {
      const raw = await kv.get(HISTORY_KEY);
      const parsed = parseHistory(raw);
      if (parsed.status === "ok") return parsed.entries;
      if (parsed.status === "invalid" && raw !== undefined && raw !== null) {
        await kv.set(HISTORY_BACKUP_KEY, raw);
      }
      return [];
    },
    async saveHistory(entries: HistoryEntry[]): Promise<void> {
      const current = parseHistory(await kv.get(HISTORY_KEY));
      if (current.status === "newer") return;
      await kv.set(HISTORY_KEY, { version: HISTORY_VERSION, entries });
    },
    close: () => db.close(),
    destroy: () => db.destroy(),
  };
}

let pending: Promise<OkrStorage> | null = null;

/**
 * Shared app connection. A failed open is not cached, so the retry action can
 * try again without reloading the page.
 */
export function getOkrStorage(): Promise<OkrStorage> {
  pending ??= openOkrStorage().catch((error: unknown) => {
    pending = null;
    throw error;
  });
  return pending;
}
