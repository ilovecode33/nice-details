import type { OKRState, RealtimeStatus } from "@ilovecode33/okr-shared";
import { MAX_MESSAGE_BYTES, ROOM_PATTERN } from "@ilovecode33/okr-shared/protocol";
import { decryptState, encryptState, importRoomKey } from "../crypto";
import { syncSocketUrl } from "./links";
import { parseServerMessage, serializedSize, type ServerMessage } from "./messages";
import type { RealtimeOptions, RealtimeSession } from "./types";

const SOCKET_OPEN = 1;

class RealtimeClient implements RealtimeSession {
  readonly room: string;

  private readonly options: RealtimeOptions;
  private socket: WebSocket | null = null;
  private currentStatus: RealtimeStatus = "connecting";
  private closed = false;
  private initialSent = false;
  private pendingState: OKRState | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private attempts = 0;
  private keyPromise: Promise<CryptoKey> | null = null;
  private stateChain: Promise<void> = Promise.resolve();

  constructor(options: RealtimeOptions) {
    if (!ROOM_PATTERN.test(options.room)) {
      throw new Error("Invalid sync room");
    }
    this.options = options;
    this.room = options.room;
    this.connect();
  }

  get status(): RealtimeStatus {
    return this.currentStatus;
  }

  sendState(state: OKRState): void {
    this.pendingState = state;
    if (this.socket?.readyState === SOCKET_OPEN) this.flushState();
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.clearReconnect();
    this.setStatus("closed");
    this.closeSocket();
  }

  private connect(): void {
    if (this.closed) return;
    this.clearReconnect();
    this.setStatus(this.attempts === 0 ? "connecting" : "reconnecting");
    const socket = this.options.socketFactory
      ? this.options.socketFactory(syncSocketUrl(this.options.url, this.room))
      : new WebSocket(syncSocketUrl(this.options.url, this.room));
    this.socket = socket;

    socket.addEventListener("open", () => {
      if (this.closed) return;
      this.attempts = 0;
      this.setStatus("connected");
      this.sendRaw({ type: "hello", device: this.options.device });
      if (this.pendingState) this.flushState();
    });
    socket.addEventListener("message", (event) => this.handleMessage(event.data));
    socket.addEventListener("close", () => this.scheduleReconnect(socket));
    socket.addEventListener("error", () => this.scheduleReconnect(socket));
  }

  private handleMessage(data: unknown): void {
    const message = parseServerMessage(typeof data === "string" ? data : null);
    if (!message) return;
    if (message.type === "welcome" || message.type === "peers") {
      this.options.onPeers?.(message.peers);
      if (message.type === "welcome") {
        this.options.onVersion?.({ revision: message.revision, updatedAt: message.updatedAt });
        if (!this.initialSent && this.options.initialState && message.revision === 0) {
          this.initialSent = true;
          this.pendingState = this.options.initialState;
          this.flushState();
        }
      }
    } else if (message.type === "state") {
      void this.handleStateMessage(message);
    } else if (message.type === "ack") {
      this.options.onVersion?.({ revision: message.revision, updatedAt: message.updatedAt });
    }
  }

  private getKey(): Promise<CryptoKey> {
    this.keyPromise ??= importRoomKey(this.options.key);
    return this.keyPromise;
  }

  private async handleStateMessage(
    message: Extract<ServerMessage, { type: "state" }>,
  ): Promise<void> {
    const meta = { revision: message.revision, updatedAt: message.updatedAt };
    this.options.onVersion?.(meta);
    try {
      const key = await this.getKey();
      const state = await decryptState(key, message.payload);
      this.options.onState?.(state, meta);
    } catch (error) {
      this.options.onError?.(error instanceof Error ? error : new Error(String(error)));
    }
  }

  private flushState(): void {
    if (!this.pendingState || this.socket?.readyState !== SOCKET_OPEN) return;
    const state = this.pendingState;
    this.pendingState = null;
    this.initialSent = true;
    this.stateChain = this.stateChain
      .then(async () => {
        const key = await this.getKey();
        const payload = await encryptState(key, state);
        if (this.socket?.readyState !== SOCKET_OPEN) {
          this.pendingState ??= state;
          return;
        }
        const message = { type: "state", payload } as const;
        if (serializedSize(message) > MAX_MESSAGE_BYTES) {
          this.options.onError?.(
            new Error(
              "This room holds too much data for one sync message (64 KB). Delete old objectives or use a new room.",
            ),
          );
          return;
        }
        this.sendRaw(message);
      })
      .catch((error: unknown) => {
        this.options.onError?.(error instanceof Error ? error : new Error(String(error)));
      })
      .then(() => {
        if (this.pendingState) this.flushState();
      });
  }

  private sendRaw(message: unknown): void {
    if (this.socket?.readyState !== SOCKET_OPEN) return;
    this.socket.send(JSON.stringify(message));
  }

  private scheduleReconnect(socket: WebSocket): void {
    if (this.closed || this.socket !== socket) return;
    this.socket = null;
    try {
      socket.close();
    } catch {
      /* Already closed. */
    }
    this.attempts += 1;
    const delay = Math.min(1000 * 2 ** (this.attempts - 1), 10_000);
    this.setStatus("reconnecting");
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  private clearReconnect(): void {
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private closeSocket(): void {
    const socket = this.socket;
    this.socket = null;
    if (socket) {
      try {
        socket.close();
      } catch {
        /* Already closed. */
      }
    }
  }

  private setStatus(next: RealtimeStatus): void {
    if (this.currentStatus === next) return;
    this.currentStatus = next;
    this.options.onStatus?.(next);
  }
}

/** Opens a realtime room; reconnects automatically until closed. */
export function createRealtimeSession(options: RealtimeOptions): RealtimeSession {
  return new RealtimeClient(options);
}
