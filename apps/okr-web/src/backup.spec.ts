import { describe, expect, test } from "@rstest/core";
import { createSampleState } from "@ilovecode33/okr-shared";
import { acceptPrivacy } from "./onboarding";
import { BACKUP_FORMAT_VERSION, backupFileName, createBackup } from "./backup";
import type { OkrStorage } from "./storage";

const NOW = new Date("2026-11-30T09:47:12Z");

function fakeStorage(): OkrStorage {
  return {
    load: async () => createSampleState(),
    save: async () => {},
    loadView: async () => ({ period: "all", sort: "progress" }),
    saveView: async () => {},
    loadSyncRoom: async () => ({
      room: "room-abcdefghijklmnop",
      role: "host",
      key: "A".repeat(43),
    }),
    saveSyncRoom: async () => {},
    clearSyncRoom: async () => {},
    loadDeviceName: async () => "Mac · Chrome",
    saveDeviceName: async () => {},
    loadOnboarding: async () => ({ status: "ok", value: acceptPrivacy() }),
    saveOnboarding: async () => {},
    close: () => {},
    destroy: async () => {},
  };
}

async function unzip(blob: Blob): Promise<Map<string, string>> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const view = new DataView(bytes.buffer);
  const files = new Map<string, string>();
  const eocd = bytes.length - 22;
  const count = view.getUint16(eocd + 10, true);
  let offset = view.getUint32(eocd + 16, true);
  const decoder = new TextDecoder();
  for (let index = 0; index < count; index += 1) {
    const nameLength = view.getUint16(offset + 28, true);
    const size = view.getUint32(offset + 24, true);
    const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLength));
    const localOffset = view.getUint32(offset + 42, true);
    const localNameLength = view.getUint16(localOffset + 26, true);
    const start = localOffset + 30 + localNameLength;
    files.set(name, decoder.decode(bytes.subarray(start, start + size)));
    offset += 46 + nameLength;
  }
  return files;
}

describe("backupFileName", () => {
  test("uses the UTC timestamp", () => {
    expect(backupFileName(NOW)).toBe("okr-backup-20261130-0947.zip");
  });
});

describe("createBackup", () => {
  test("collects every stored document into a zip", async () => {
    const backup = await createBackup(fakeStorage(), {
      appVersion: "1.2.3",
      now: NOW,
      readStorage: (key) =>
        ({
          "gallery.theme": "dark",
          "gallery.accent": "warmth",
          "okr-web.locale": "zh-TW",
        })[key] ?? null,
    });

    expect(backup.fileName).toBe("okr-backup-20261130-0947.zip");
    expect(backup.blob.type).toBe("application/zip");

    const files = await unzip(backup.blob);
    expect([...files.keys()].sort()).toEqual([
      "manifest.json",
      "okr.json",
      "onboarding.json",
      "preferences.json",
      "sync.json",
    ]);

    const manifest = JSON.parse(files.get("manifest.json") ?? "{}");
    expect(manifest).toMatchObject({
      app: "My OKRs",
      formatVersion: BACKUP_FORMAT_VERSION,
      exportedAt: NOW.toISOString(),
      appVersion: "1.2.3",
    });

    const preferences = JSON.parse(files.get("preferences.json") ?? "{}");
    expect(preferences).toEqual({
      view: { period: "all", sort: "progress" },
      locale: "zh-TW",
      theme: "dark",
      accent: "warmth",
    });

    const sync = JSON.parse(files.get("sync.json") ?? "{}");
    expect(sync.deviceName).toBe("Mac · Chrome");
    expect(sync.room.role).toBe("host");

    expect(JSON.parse(files.get("okr.json") ?? "{}").objectives).toHaveLength(3);
    expect(JSON.parse(files.get("onboarding.json") ?? "{}").status).toBe("ok");
  });

  test("survives blocked localStorage", async () => {
    const backup = await createBackup(fakeStorage(), {
      appVersion: "1.2.3",
      now: NOW,
      readStorage: () => {
        throw new Error("blocked");
      },
    });
    // The reader is guarded by the caller; the archive still builds.
    expect(backup.blob.size).toBeGreaterThan(0);
  });
});
