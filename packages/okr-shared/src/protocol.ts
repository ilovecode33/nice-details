/** Maximum serialized WebSocket payload allowed by the realtime relay (64 KB). */
export const MAX_MESSAGE_BYTES = 64 * 1024;

/** URL-safe room identifier pattern shared by client links and the Worker. */
export const ROOM_PATTERN = /^[A-Za-z0-9_-]{16,64}$/;

export interface RealtimePeer {
  id: string;
  device: string;
}

export interface EncryptedPayload {
  iv: string;
  data: string;
}

export type RealtimeClientMessage =
  | { type: "hello"; device: string }
  | { type: "state"; payload: EncryptedPayload }
  | { type: "ping" };

export type RealtimeServerMessage =
  | {
      type: "welcome";
      room: string;
      peers: RealtimePeer[];
      revision: number;
      updatedAt: string | null;
    }
  | { type: "peers"; peers: RealtimePeer[] }
  | {
      type: "state";
      payload: EncryptedPayload;
      revision: number;
      updatedAt: string;
    }
  | { type: "ack"; revision: number; updatedAt: string }
  | { type: "pong" }
  | { type: "error"; message: string };
