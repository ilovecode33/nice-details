import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { RoomState, ShowerStatus, WallParams } from "@ilovecode33/image-gallery-shared";
import { DEFAULT_WALL_PARAMS } from "@ilovecode33/image-gallery-shared";
import { RoomSocket, type WsRole } from "../ws";

interface RoomContextValue {
  connected: boolean;
  state: RoomState;
  showerStatus: ShowerStatus | null;
  params: WallParams;
  sendControl: (payload: {
    params?: WallParams;
    seed?: number;
    playing?: boolean;
    speed?: number;
  }) => void;
  /** Update params locally now, debounce the WS broadcast (slider-friendly). */
  sendParamsDebounced: (next: WallParams) => void;
  sendStatus: (status: ShowerStatus) => void;
}

const defaultState: RoomState = {
  params: DEFAULT_WALL_PARAMS,
  seed: 0,
  playing: true,
  speed: 1,
  showers: 0,
  controllers: 0,
  updatedAt: "",
};

const RoomContext = createContext<RoomContextValue | null>(null);

export function RoomProvider({ role, children }: { role: WsRole; children: ReactNode }) {
  const [connected, setConnected] = useState(false);
  const [state, setState] = useState<RoomState>(defaultState);
  const [showerStatus, setShowerStatus] = useState<ShowerStatus | null>(null);
  const [params, setParams] = useState<WallParams>(DEFAULT_WALL_PARAMS);
  const socketRef = useRef<RoomSocket | null>(null);
  const paramsJsonRef = useRef<string>(JSON.stringify(DEFAULT_WALL_PARAMS));
  const debounceRef = useRef<number | undefined>(undefined);
  const pendingParamsRef = useRef<WallParams | null>(null);

  useEffect(() => {
    const socket = new RoomSocket(role, {
      onOpen: () => setConnected(true),
      onClose: () => setConnected(false),
      onState: (s) => {
        setState(s);
        // Only replace params when content actually changed. The backend
        // broadcasts state on every event (hello, status, counts); replacing
        // params each time would rebuild the wall and cause visible flicker.
        if (!s.params) return;
        const json = JSON.stringify(s.params);
        if (json !== paramsJsonRef.current) {
          paramsJsonRef.current = json;
          setParams(s.params);
        }
      },
      onStatus: (s) => setShowerStatus(s),
      onImageReady: () => {
        // Gallery list refresh is handled by GalleryContext via a custom event.
        window.dispatchEvent(new CustomEvent("gallery:refresh"));
      },
      onImagesChanged: () => {
        window.dispatchEvent(new CustomEvent("gallery:refresh"));
      },
    });
    socketRef.current = socket;
    socket.connect();
    return () => {
      socket.close();
      socketRef.current = null;
      if (debounceRef.current !== undefined) window.clearTimeout(debounceRef.current);
    };
  }, [role]);

  const sendControl = useCallback(
    (payload: { params?: WallParams; seed?: number; playing?: boolean; speed?: number }) => {
      if (payload.params) {
        const json = JSON.stringify(payload.params);
        if (json !== paramsJsonRef.current) {
          paramsJsonRef.current = json;
          setParams(payload.params);
        }
      }
      socketRef.current?.send({ type: "control", payload });
    },
    [],
  );

  const sendParamsDebounced = useCallback((next: WallParams) => {
    const json = JSON.stringify(next);
    if (json === paramsJsonRef.current) return;
    // Update local UI immediately; delay only the network broadcast.
    paramsJsonRef.current = json;
    setParams(next);
    pendingParamsRef.current = next;
    if (debounceRef.current !== undefined) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      const p = pendingParamsRef.current;
      pendingParamsRef.current = null;
      if (p) socketRef.current?.send({ type: "control", payload: { params: p } });
    }, 120);
  }, []);

  const sendStatus = useCallback((status: ShowerStatus) => {
    socketRef.current?.send({ type: "status", payload: status });
  }, []);

  return (
    <RoomContext.Provider
      value={{
        connected,
        state,
        showerStatus,
        params,
        sendControl,
        sendParamsDebounced,
        sendStatus,
      }}
    >
      {children}
    </RoomContext.Provider>
  );
}

export function useRoom(): RoomContextValue {
  const ctx = useContext(RoomContext);
  if (!ctx) throw new Error("useRoom must be used inside RoomProvider");
  return ctx;
}
