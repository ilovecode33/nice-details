import { useEffect, useRef, useState } from "react";
import type {
  OKRState,
  RealtimeStateMeta,
  RealtimeStatus,
  StoredSyncRoom,
} from "@ilovecode33/okr-shared";
import type { RealtimePeer } from "@ilovecode33/okr-shared/protocol";
import { createRoomKey } from "./crypto";
import { resolveRemoteState } from "./mergeRemote";
import {
  buildSyncUrl,
  createRealtimeSession,
  createRoomId,
  parseSyncLink,
  type RealtimeSession,
} from "./realtime";
import { useDeviceRoomBoot, type SyncMode } from "./useDeviceRoomBoot";

export type { SyncMode };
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

/** Manages realtime room connection, remote merges, clipboard link sharing, and teardown. */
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
  const boot = useDeviceRoomBoot({
    initialRoom,
    loadStoredRoom,
    loadStoredDeviceName,
    saveStoredDeviceName,
  });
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
  const firstStateRef = useRef(true);
  const copiedTimer = useRef<number | null>(null);

  stateRef.current = state;
  onRemoteStateRef.current = onRemoteState;
  translateErrorRef.current = translateError;

  useEffect(() => {
    return () => {
      if (copiedTimer.current !== null) window.clearTimeout(copiedTimer.current);
    };
  }, []);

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

  function connectRoom(nextRoom: string, role: SyncMode, nextKey: string) {
    sessionRef.current?.close();
    firstStateRef.current = true;
    setRevision(0);
    setUpdatedAt(null);
    const session = createRealtime({
      url: syncUrl,
      room: nextRoom,
      key: nextKey,
      device: boot.deviceName,
      ...(role === "host" ? { initialState: stateRef.current } : {}),
      onState: applyRemoteState,
      onVersion: (meta) => {
        setRevision(meta.revision);
        setUpdatedAt(meta.updatedAt);
      },
      onPeers: setPeers,
      onStatus: (next) => {
        setStatus(next);
        if (next === "connected") readyToSendRef.current = true;
      },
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
    if (!boot.started) return;
    readyToSendRef.current = false;
    skipSendRef.current = false;
    setPeers([]);
    setError("");
    setCopied(false);
    setShowScanner(false);
    setRevision(0);
    setUpdatedAt(null);

    if (boot.mode === "host" && boot.pendingRoom) {
      connectRoom(boot.pendingRoom.room, "host", boot.pendingRoom.key);
    } else if (boot.mode === "join" && boot.pendingRoom) {
      connectRoom(boot.pendingRoom.room, "join", boot.pendingRoom.key);
    } else {
      setStatus("idle");
      setRoom("");
      setRoomUrl("");
    }

    return () => {
      sessionRef.current?.close();
      sessionRef.current = null;
    };
  }, [boot.started, boot.mode, boot.deviceName, boot.pendingRoom, createRealtime, syncUrl]);

  useEffect(() => {
    if (!boot.started || !readyToSendRef.current) return;
    if (skipSendRef.current) {
      skipSendRef.current = false;
      return;
    }
    sessionRef.current?.sendState(state);
  }, [state, boot.started]);

  function selectHost() {
    boot.setMode("host");
    boot.setPendingRoom({ room: createRoomId(), key: createRoomKey() });
    boot.setStarted(true);
  }

  function selectJoin() {
    boot.setMode("join");
    boot.setPendingRoom(null);
    boot.setStarted(true);
  }

  function resetRoomUi() {
    boot.setStarted(false);
    boot.setMode("host");
    boot.setPendingRoom(null);
    setStatus("idle");
    setRoom("");
    setRoomUrl("");
    setPeers([]);
    setError("");
    setShowScanner(false);
  }

  function joinWith(value: string) {
    if (boot.mode !== "join" || !value.trim()) return;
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
      if (copiedTimer.current !== null) window.clearTimeout(copiedTimer.current);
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
    mode: boot.mode,
    started: boot.started,
    booted: boot.booted,
    deviceName: boot.deviceName,
    nameDraft: boot.nameDraft,
    setNameDraft: boot.setNameDraft,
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
    applyDeviceName: boot.applyDeviceName,
    selectHost,
    selectJoin,
    backToChoice: resetRoomUi,
    joinWith,
    copyLink,
    disconnect,
  };
}
