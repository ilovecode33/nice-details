import { createZip, type ZipEntry } from "@ilovecode33/browser-export";
import { ACCENT_STORAGE_KEY, THEME_STORAGE_KEY } from "@ilovecode33/ui";
import type { OkrStorage } from "./storage/storage";

/** Bumped when the archive layout changes, so a future import can migrate. */
export const BACKUP_FORMAT_VERSION = 1;

/** localStorage keys that are not part of the IndexedDB document. */
export const LOCALE_STORAGE_KEY = "okr-web.locale";

export interface BackupOptions {
  /** Version baked into the running app, recorded for diagnostics. */
  appVersion: string;
  /** Injectable clock so the archive and file name are deterministic in tests. */
  now?: Date;
  /** localStorage reader; defaults to the real one, guarded for blocked storage. */
  readStorage?: (key: string) => string | null;
}

export interface Backup {
  fileName: string;
  blob: Blob;
}

/** `okr-backup-20261130-0947.zip` in UTC, so exports sort chronologically. */
export function backupFileName(now: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return [
    "okr-backup-",
    now.getUTCFullYear(),
    pad(now.getUTCMonth() + 1),
    pad(now.getUTCDate()),
    "-",
    pad(now.getUTCHours()),
    pad(now.getUTCMinutes()),
    ".zip",
  ].join("");
}

function defaultRead(key: string): string | null {
  try {
    return globalThis.localStorage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/**
 * Collects everything the app persists on this device into one zip: the OKR
 * document, the saved period/sort view, the sync room (including its key), the
 * device name, the consent record, and the localStorage preferences. Import is
 * not implemented yet; this is a safety copy for the user.
 */
export async function createBackup(
  storage: OkrStorage,
  { appVersion, now = new Date(), readStorage = defaultRead }: BackupOptions,
): Promise<Backup> {
  const read = (key: string): string | null => {
    try {
      return readStorage(key);
    } catch {
      return null;
    }
  };

  const [state, view, syncRoom, deviceName, onboarding] = await Promise.all([
    storage.load(),
    storage.loadView(),
    storage.loadSyncRoom(),
    storage.loadDeviceName(),
    storage.loadOnboarding(),
  ]);

  const files: ZipEntry[] = [
    {
      name: "okr.json",
      content: JSON.stringify(state, null, 2),
    },
    {
      name: "preferences.json",
      content: JSON.stringify(
        {
          view,
          locale: read(LOCALE_STORAGE_KEY),
          theme: read(THEME_STORAGE_KEY),
          accent: read(ACCENT_STORAGE_KEY),
        },
        null,
        2,
      ),
    },
    {
      name: "sync.json",
      content: JSON.stringify({ room: syncRoom, deviceName }, null, 2),
    },
    {
      name: "onboarding.json",
      content: JSON.stringify(onboarding, null, 2),
    },
    {
      name: "manifest.json",
      content: JSON.stringify(
        {
          app: "My OKRs",
          formatVersion: BACKUP_FORMAT_VERSION,
          exportedAt: now.toISOString(),
          appVersion,
          files: ["okr.json", "preferences.json", "sync.json", "onboarding.json"],
          includesSecrets: ["sync.json room key"],
        },
        null,
        2,
      ),
    },
  ];

  return {
    fileName: backupFileName(now),
    blob: createZip(files, now),
  };
}
