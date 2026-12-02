import {
  RealtimePeerSchema,
  RealtimeStateMetaSchema,
  RealtimeStatusSchema,
  SyncTargetSchema,
  type OKRState,
  type RealtimeStateMeta,
  type RealtimeStatus,
  type SyncTarget,
} from "@ilovecode33/okr-shared";
import type { RealtimePeer } from "@ilovecode33/okr-shared/protocol";

export {
  RealtimePeerSchema,
  RealtimeStateMetaSchema,
  RealtimeStatusSchema,
  SyncTargetSchema,
  type OKRState,
  type RealtimePeer,
  type RealtimeStateMeta,
  type RealtimeStatus,
  type SyncTarget,
};

export interface RealtimeOptions {
  /** Base URL of the realtime Worker. */
  url: string;
  room: string;
  key: string;
  device: string;
  /** Sent once after the first successful connection (hosts use this). */
  initialState?: OKRState;
  onState?: (state: unknown, meta: RealtimeStateMeta) => void;
  onVersion?: (meta: RealtimeStateMeta) => void;
  onPeers?: (peers: RealtimePeer[]) => void;
  onStatus?: (status: RealtimeStatus) => void;
  onError?: (error: Error) => void;
  /** Injected in tests. */
  socketFactory?: (url: string) => WebSocket;
}

export interface RealtimeSession {
  readonly room: string;
  readonly status: RealtimeStatus;
  sendState(state: OKRState): void;
  close(): void;
}
