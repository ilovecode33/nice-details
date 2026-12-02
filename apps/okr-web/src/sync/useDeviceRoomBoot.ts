import { useEffect, useState } from "react";
import type { StoredSyncRoom, SyncTarget } from "@ilovecode33/okr-shared";
import { randomDeviceName } from "./deviceName";
import { parseSyncLink } from "./realtime";

export type SyncMode = "host" | "join";

/** Restores persisted sync room and device name on panel boot and provides name editing state. */
export function useDeviceRoomBoot({
  initialRoom,
  loadStoredRoom,
  loadStoredDeviceName,
  saveStoredDeviceName,
}: {
  initialRoom: string;
  loadStoredRoom?: () => Promise<StoredSyncRoom | null>;
  loadStoredDeviceName?: () => Promise<string | null>;
  saveStoredDeviceName?: (name: string) => Promise<void>;
}) {
  const [mode, setMode] = useState<SyncMode>("host");
  const [started, setStarted] = useState(false);
  const [booted, setBooted] = useState(false);
  const [pendingRoom, setPendingRoom] = useState<SyncTarget | null>(null);
  const [deviceName, setDeviceName] = useState(() => randomDeviceName());
  const [nameDraft, setNameDraft] = useState(deviceName);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const [savedRoom, savedDevice] = await Promise.all([
        loadStoredRoom?.(),
        loadStoredDeviceName?.(),
      ]);
      if (cancelled) return;
      if (savedDevice) {
        setDeviceName(savedDevice);
        setNameDraft(savedDevice);
      } else {
        void saveStoredDeviceName?.(deviceName);
      }
      const linkRoom = parseSyncLink(initialRoom);
      if (linkRoom) {
        setMode("join");
        setPendingRoom(linkRoom);
        setStarted(true);
      } else if (savedRoom) {
        setMode(savedRoom.role);
        setPendingRoom({ room: savedRoom.room, key: savedRoom.key });
        setStarted(true);
      }
      setBooted(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [initialRoom, loadStoredRoom, loadStoredDeviceName]);

  function applyDeviceName() {
    const next = nameDraft.trim();
    if (!next || next === deviceName) return;
    void saveStoredDeviceName?.(next);
    setDeviceName(next);
    setNameDraft(next);
  }

  return {
    mode,
    setMode,
    started,
    setStarted,
    booted,
    pendingRoom,
    setPendingRoom,
    deviceName,
    nameDraft,
    setNameDraft,
    applyDeviceName,
  };
}
