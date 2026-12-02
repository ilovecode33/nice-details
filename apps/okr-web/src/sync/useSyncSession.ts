import { useEffect, useRef, useState } from "react";
import type {
  OKRState,
  RealtimeStateMeta,
  RealtimeStatus,
  StoredSyncRoom,
  SyncTarget,
} from "@ilovecode33/okr-shared";
import type { RealtimePeer } from "@ilovecode33/okr-shared/protocol";
import { createRoomKey } from "./crypto";
import { randomDeviceName } from "./deviceName";
import { resolveRemoteState } from "./mergeRemote";
import {
  buildSyncUrl,
  createRealtimeSession,
  createRoomId,
  parseSyncLink,
  type RealtimeSession,
} from "./realtime";

export type SyncMode = "host" | "join";
export type PanelStatus = RealtimeStatus | "idle";

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export interface UseSyncSessionOptions {
  state: OKRState;
  onRemoteState: (state: OKRState) => void;
  onStatusChange?: (status: PanelStatus) => void;
  onDisconnect?: () => void;
  onClose: () => void;
  initialRoom: string;
  createRealtime: typeof createRealtimeSession;
  syncUrl: string;
  loadStoredRoom?: () => Promise<StoredSyncRoom | null>;
  saveStoredRoom?: (room: StoredSyncRoom) => Promise<void>;
  clearStoredRoom?: () => Promise<void>;
  loadStoredDeviceName?: () => Promise<string | null>;
  saveStoredDeviceName?: (name: string) => Promise<void>;
  translateError: (key: "sync.newerVersion" | "sync.invalidState" | "sync.invalidLink") => string;
}

/** Manages realtime room boot, reconnection, remote merges, clipboard link sharing, and teardown. */
export function useSyncSession({
  state,
  onRemoteState,
  onStatusChange,
  onDisconnect,
  onClose,
  initialRoom,
  createRealtime,
  syncUrl,
  loadStoredRoom,
  saveStoredRoom,
  clearStoredRoom,
  loadStoredDeviceName,
  saveStoredDeviceName,
  translateError,
}: UseSyncSessionOptions) {
  const [mode, setMode] = useState<SyncMode>("host");
  const [started, setStarted] = useState(false);
  const [booted, setBooted] = useState(false);
  const [pendingRoom, setPendingRoom] = useState<SyncTarget | null>(null);
  const [deviceName, setDeviceName] = useState(() => randomDeviceName());
  const [nameDraft, setNameDraft] = useState(deviceName);
  const [status, setStatus] = useState<PanelStatus>("idle");
  const [room, setRoom] = useState("");
  const [roomUrl, setRoomUrl] = useState("");
  const [revision, setRevision] = useState(0);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [joinInput, setJoinInput] = useState("");
  const [error, setError] = useState("");
  const [peers, setPeers] = useState<RealtimePeer[]>([]);
  const [showScanner, setShowScanner] = useState(false);
  const [copied, setCopied] = useState(false);

  const sessionRef = useRef<RealtimeSession | null>(null);
  const stateRef = useRef(state);
  const onRemoteStateRef = useRef(onRemoteState);
  const translateErrorRef = useRef(translateError);
  const skipSendRef = useRef(false);
  const readyToSendRef = useRef(false);
  /** Adopt only the first state of a session, and only on a fresh install. */
  const firstStateRef = useRef(true);
  const copiedTimer = useRef<number | null>(null);

  stateRef.current = state;
  onRemoteStateRef.current = onRemoteState;
  translateErrorRef.current = translateError;

  useEffect(() => {
    return () => {
      if (copiedTimer.current !== null) {
        window.clearTimeout(copiedTimer.current);
      }
    };
  }, []);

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

  useEffect(() => {
    onStatusChange?.(status);
  }, [status, onStatusChange]);

  function applyRemoteState(value: unknown, meta: RealtimeStateMeta) {
    setRevision(meta.revision);
    setUpdatedAt(meta.updatedAt);
    const merged = resolveRemoteState(stateRef.current, value, firstStateRef.current);
    if (!merged.ok) {
      setError(translateErrorRef.current(merged.errorKey));
      return;
    }
    firstStateRef.current = false;
    stateRef.current = merged.next;
    skipSendRef.current = merged.skipSend;
    readyToSendRef.current = true;
    onRemoteStateRef.current(merged.next);
  }

  function handleStatus(next: RealtimeStatus) {
    setStatus(next);
    if (next === "connected") readyToSendRef.current = true;
  }

  function connectRoom(nextRoom: string, role: SyncMode, nextKey: string) {
    sessionRef.current?.close();
    firstStateRef.current = true;
    setRevision(0);
    setUpdatedAt(null);
    const session = createRealtime({
      url: syncUrl,
      room: nextRoom,
      key: nextKey,
      device: deviceName,
      ...(role === "host" ? { initialState: stateRef.current } : {}),
      onState: applyRemoteState,
      onVersion: (meta) => {
        setRevision(meta.revision);
        setUpdatedAt(meta.updatedAt);
      },
      onPeers: setPeers,
      onStatus: handleStatus,
      onError: (reason) => setError(messageOf(reason)),
    });
    sessionRef.current = session;
    void saveStoredRoom?.({ room: nextRoom, role, key: nextKey });
    setRoom(nextRoom);
    setRoomUrl(
      buildSyncUrl(`${window.location.origin}${window.location.pathname}`, nextRoom, nextKey),
    );
    setStatus(session.status);
    setError("");
  }

  useEffect(() => {
    if (!started) return;
    readyToSendRef.current = false;
    skipSendRef.current = false;
    setPeers([]);
    setError("");
    setCopied(false);
    setShowScanner(false);
    setRevision(0);
    setUpdatedAt(null);

    if (mode === "host" && pendingRoom) {
      connectRoom(pendingRoom.room, "host", pendingRoom.key);
    } else if (mode === "join" && pendingRoom) {
      connectRoom(pendingRoom.room, "join", pendingRoom.key);
    } else {
      setStatus("idle");
      setRoom("");
      setRoomUrl("");
    }

    return () => {
      sessionRef.current?.close();
      sessionRef.current = null;
    };
  }, [started, mode, deviceName, pendingRoom, createRealtime, syncUrl]);

  useEffect(() => {
    if (!started || !readyToSendRef.current) return;
    if (skipSendRef.current) {
      skipSendRef.current = false;
      return;
    }
    sessionRef.current?.sendState(state);
  }, [state, started]);

  function applyDeviceName() {
    const next = nameDraft.trim();
    if (!next || next === deviceName) return;
    void saveStoredDeviceName?.(next);
    setDeviceName(next);
    setNameDraft(next);
  }

  function selectHost() {
    setMode("host");
    setPendingRoom({ room: createRoomId(), key: createRoomKey() });
    setStarted(true);
  }

  function selectJoin() {
    setMode("join");
    setPendingRoom(null);
    setStarted(true);
  }

  function resetRoomUi() {
    setStarted(false);
    setMode("host");
    setPendingRoom(null);
    setStatus("idle");
    setRoom("");
    setRoomUrl("");
    setPeers([]);
    setError("");
    setShowScanner(false);
  }

  function joinWith(value: string) {
    if (mode !== "join" || !value.trim()) return;
    const target = parseSyncLink(value);
    if (!target) {
      setError(translateErrorRef.current("sync.invalidLink"));
      return;
    }
    connectRoom(target.room, "join", target.key);
    setJoinInput("");
    setShowScanner(false);
  }

  async function copyLink() {
    if (!roomUrl) return;
    try {
      await navigator.clipboard.writeText(roomUrl);
      setCopied(true);
      if (copiedTimer.current !== null) {
        window.clearTimeout(copiedTimer.current);
      }
      copiedTimer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch (reason) {
      setError(messageOf(reason));
    }
  }

  function disconnect() {
    void clearStoredRoom?.();
    resetRoomUi();
    setRevision(0);
    setUpdatedAt(null);
    if (onDisconnect) onDisconnect();
    else onClose();
  }

  return {
    mode,
    started,
    booted,
    deviceName,
    nameDraft,
    setNameDraft,
    status,
    room,
    roomUrl,
    revision,
    updatedAt,
    joinInput,
    setJoinInput,
    error,
    peers,
    showScanner,
    setShowScanner,
    copied,
    applyDeviceName,
    selectHost,
    selectJoin,
    backToChoice: resetRoomUi,
    joinWith,
    copyLink,
    disconnect,
  };
}
