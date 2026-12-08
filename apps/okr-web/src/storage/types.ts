import { z } from "zod";
import {
  StoredSyncRoomSchema,
  StoredViewSchema,
  type HistoryEntry,
  type OKRState,
  type OnboardingRead,
  type StoredOnboarding,
  type StoredSyncRoom,
  type StoredView,
} from "@ilovecode33/okr-shared";

export { StoredSyncRoomSchema, StoredViewSchema, type StoredSyncRoom, type StoredView };

export const OKR_DATABASE = "okr-web";
export const OKR_DATABASE_VERSION = 1;
export const OKR_STORE = "state";
export const OKR_KEY = "current";
/** Copy of a state that failed validation, kept for manual recovery. */
export const OKR_BACKUP_KEY = "current.corrupt";
export const SYNC_ROOM_KEY = "sync-room";
export const SYNC_ROOM_VERSION = 1;
export const VIEW_KEY = "view";
export const VIEW_VERSION = 1;
export const DEVICE_NAME_KEY = "device-name";
/** First-run onboarding + privacy consent, stored separately from user data. */
export const ONBOARDING_KEY = "onboarding";
/** Corrupt onboarding values are copied here before falling back. */
export const ONBOARDING_BACKUP_KEY = "onboarding.corrupt";
/** Local version history (up to 20 snapshots), stored strictly on this device. */
export const HISTORY_KEY = "history";
/** Corrupt history values are copied here before falling back. */
export const HISTORY_BACKUP_KEY = "history.corrupt";
/**
 * Display name from the release that stored it only on this device.
 * The next successful load copies it into the document profile, then
 * removes the key. A non-string value is left in place.
 */
export const LEGACY_USER_NAME_KEY = "user-name";

export const StoredSyncRoomRecordSchema = StoredSyncRoomSchema.extend({
  // Records written before versioning have no version field.
  version: z.literal(SYNC_ROOM_VERSION).optional(),
});

export const StoredViewRecordSchema = StoredViewSchema.extend({
  version: z.literal(VIEW_VERSION).optional(),
});

export const DeviceNameSchema = z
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
  saveOnboarding(onboarding: Omit<StoredOnboarding, "version">): Promise<void>;
  /** Reads local version snapshots (newest first, up to 20). */
  loadHistory?(): Promise<HistoryEntry[]>;
  /** Persists local version snapshots; refuses to overwrite a newer-format record. */
  saveHistory?(entries: HistoryEntry[]): Promise<void>;
  close(): void;
  destroy(): Promise<void>;
}
