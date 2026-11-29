import { z } from 'zod';
import { openPersistence, type Persistence } from '@ilovecode33/persistence';
import {
  ObjectiveSortSchema,
  createSampleState,
  parseState,
  STORAGE_KEY,
  type OKRState,
} from '@ilovecode33/okr-shared';
import { RoomKeySchema } from './crypto';
import { ONBOARDING_VERSION, parseOnboarding, type OnboardingRead, type StoredOnboarding } from './onboarding';

export const OKR_DATABASE = 'okr-web';
export const OKR_DATABASE_VERSION = 1;
export const OKR_STORE = 'state';
const OKR_KEY = 'current';
/** Copy of a state that failed validation, kept for manual recovery. */
const OKR_BACKUP_KEY = 'current.corrupt';
const SYNC_ROOM_KEY = 'sync-room';
const SYNC_ROOM_VERSION = 1;
const VIEW_KEY = 'view';
const VIEW_VERSION = 1;
const DEVICE_NAME_KEY = 'device-name';
/** First-run onboarding + privacy consent, stored separately from user data. */
const ONBOARDING_KEY = 'onboarding';
/** Corrupt onboarding values are copied here before falling back. */
const ONBOARDING_BACKUP_KEY = 'onboarding.corrupt';
/**
 * Display name from the release that stored it only on this device.
 * The next successful load copies it into the document profile, then
 * removes the key. A non-string value is left in place.
 */
const LEGACY_USER_NAME_KEY = 'user-name';
const SYNC_ROOM_PATTERN = /^[A-Za-z0-9_-]{16,64}$/;
const VIEW_PERIOD_PATTERN = /^(all|\d{4} Q[1-4])$/;

/** Last room used by realtime sync, stored in IndexedDB. */
export const StoredSyncRoomSchema = z.object({
  room: z.string().regex(SYNC_ROOM_PATTERN),
  role: z.enum(['host', 'join']),
  key: RoomKeySchema,
});
export type StoredSyncRoom = z.infer<typeof StoredSyncRoomSchema>;

const StoredSyncRoomRecordSchema = StoredSyncRoomSchema.extend({
  // Records written before versioning have no version field.
  version: z.literal(SYNC_ROOM_VERSION).optional(),
});

/** Period and sort filters, restored on the next visit. */
export const StoredViewSchema = z.object({
  period: z.string().regex(VIEW_PERIOD_PATTERN),
  sort: ObjectiveSortSchema,
});
export type StoredView = z.infer<typeof StoredViewSchema>;

const StoredViewRecordSchema = StoredViewSchema.extend({
  version: z.literal(VIEW_VERSION).optional(),
});

const DeviceNameSchema = z
  .string()
  .transform((value) => value.trim().slice(0, 40))
  .pipe(z.string().min(1));

/** Storage contract used by the app and injected in tests. */
export interface OkrStorage {
  load(): Promise<OKRState>;
  save(state: OKRState): Promise<void>;
  loadView(): Promise<StoredView | null>;
  saveView(view: StoredView): Promise<void>;
  loadSyncRoom(): Promise<StoredSyncRoom | null>;
  saveSyncRoom(room: StoredSyncRoom): Promise<void>;
  clearSyncRoom(): Promise<void>;
  loadDeviceName(): Promise<string | null>;
  saveDeviceName(name: string): Promise<void>;
  /** Reads first-run onboarding + privacy consent; never throws, never rewrites. */
  loadOnboarding(): Promise<OnboardingRead>;
  /** Persists explicit privacy acceptance; refuses to overwrite a newer record. */
  saveOnboarding(onboarding: Omit<StoredOnboarding, 'version'>): Promise<void>;
  close(): void;
  destroy(): Promise<void>;
}

/**
 * Moves pre-IndexedDB data from localStorage into IndexedDB once. The legacy
 * key is left untouched when the value cannot be read, so nothing is lost.
 */
function migrateLegacyState(): OKRState | null {
  try {
    const storage = globalThis.localStorage;
    const raw = storage?.getItem(STORAGE_KEY);
    if (raw === null || raw === undefined) return null;
    const result = parseState(JSON.parse(raw));
    if (result.status !== 'ok') return null;
    storage.removeItem(STORAGE_KEY);
    return result.state;
  } catch {
    return null;
  }
}

/** Opens the IndexedDB database used by the personal OKR app. */
export async function openOkrStorage(
  name = OKR_DATABASE,
): Promise<OkrStorage> {
  const db: Persistence = await openPersistence({
    name,
    version: OKR_DATABASE_VERSION,
    stores: {
      [OKR_STORE]: { type: 'kv' },
    },
  });
  const kv = db.kv<unknown>(OKR_STORE);

  async function foldLegacyUserName(state: OKRState): Promise<OKRState> {
    const raw = await kv.get(LEGACY_USER_NAME_KEY);
    if (typeof raw !== 'string') return state;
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

  return {
    async load() {
      const raw = await kv.get(OKR_KEY);
      if (raw !== undefined) {
        const parsed = parseState(raw);
        if (parsed.status === 'ok') {
          if (parsed.migrated) await kv.set(OKR_KEY, parsed.state);
          return foldLegacyUserName(parsed.state);
        }
        if (parsed.status === 'newer') {
          // Never overwrite data written by a newer app version.
          throw new Error(
            `Your saved OKRs use a newer format (version ${parsed.version}). Update the app to open them.`,
          );
        }
        // Keep the unreadable value for recovery, then start from sample data.
        await kv.set(OKR_BACKUP_KEY, raw);
        const sample = createSampleState();
        await kv.set(OKR_KEY, sample);
        return foldLegacyUserName(sample);
      }

      const migrated = migrateLegacyState();
      if (migrated) {
        await kv.set(OKR_KEY, migrated);
        return foldLegacyUserName(migrated);
      }

      const sample = createSampleState();
      await kv.set(OKR_KEY, sample);
      return foldLegacyUserName(sample);
    },
    save: (state) => kv.set(OKR_KEY, state),
    async loadView() {
      const parsed = StoredViewRecordSchema.safeParse(await kv.get(VIEW_KEY));
      if (!parsed.success) return null;
      return { period: parsed.data.period, sort: parsed.data.sort };
    },
    saveView: (view) => kv.set(VIEW_KEY, { version: VIEW_VERSION, ...view }),
    async loadSyncRoom() {
      const parsed = StoredSyncRoomRecordSchema.safeParse(
        await kv.get(SYNC_ROOM_KEY),
      );
      if (!parsed.success) return null;
      return {
        room: parsed.data.room,
        role: parsed.data.role,
        key: parsed.data.key,
      };
    },
    saveSyncRoom: (room) =>
      kv.set(SYNC_ROOM_KEY, { version: SYNC_ROOM_VERSION, ...room }),
    clearSyncRoom: () => kv.delete(SYNC_ROOM_KEY),
    async loadDeviceName() {
      const parsed = DeviceNameSchema.safeParse(await kv.get(DEVICE_NAME_KEY));
      return parsed.success ? parsed.data : null;
    },
    saveDeviceName: (name) => kv.set(DEVICE_NAME_KEY, name.trim().slice(0, 40)),
    async loadOnboarding() {
      const raw = await kv.get(ONBOARDING_KEY);
      const result = parseOnboarding(raw);
      if (result.status === 'none' && raw !== undefined && raw !== null) {
        // Keep the unreadable value for recovery; never silently reset it.
        await kv.set(ONBOARDING_BACKUP_KEY, raw);
      }
      return result;
    },
    async saveOnboarding(onboarding) {
      const current = parseOnboarding(await kv.get(ONBOARDING_KEY));
      if (current.status === 'newer') return; // never overwrite newer-format data
      await kv.set(ONBOARDING_KEY, { version: ONBOARDING_VERSION, ...onboarding });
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
