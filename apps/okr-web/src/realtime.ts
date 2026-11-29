import { z } from 'zod';
import type { OKRState } from '@ilovecode33/okr-shared';
import {
  EncryptedPayloadSchema,
  RoomKeySchema,
  decryptState,
  encryptState,
  importRoomKey,
} from './crypto';

export const RealtimeStatusSchema = z.enum([
  'connecting',
  'connected',
  'reconnecting',
  'closed',
  'failed',
]);
export type RealtimeStatus = z.infer<typeof RealtimeStatusSchema>;

export const RealtimePeerSchema = z.object({
  id: z.string(),
  device: z.string(),
});
export type RealtimePeer = z.infer<typeof RealtimePeerSchema>;

const ROOM_PATTERN = /^[A-Za-z0-9_-]{16,64}$/;

export const SyncTargetSchema = z.object({
  room: z.string().regex(ROOM_PATTERN),
  key: RoomKeySchema,
});
export type SyncTarget = z.infer<typeof SyncTargetSchema>;

export const RealtimeStateMetaSchema = z.object({
  revision: z.number(),
  updatedAt: z.string().nullable(),
});
export type RealtimeStateMeta = z.infer<typeof RealtimeStateMetaSchema>;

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

const TolerantPeersSchema = z
  .array(z.unknown())
  .catch([])
  .transform((items) =>
    items.flatMap((item) => {
      const parsed = RealtimePeerSchema.safeParse(item);
      return parsed.success ? [parsed.data] : [];
    }),
  );

const ServerMessageSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('welcome'),
    room: z.string().catch(''),
    peers: TolerantPeersSchema,
    revision: z.number().catch(0),
    updatedAt: z.string().nullable().catch(null),
  }),
  z.object({
    type: z.literal('peers'),
    peers: TolerantPeersSchema,
  }),
  z.object({
    type: z.literal('state'),
    payload: EncryptedPayloadSchema,
    revision: z.number().catch(0),
    updatedAt: z.string().catch(''),
  }),
  z.object({
    type: z.literal('ack'),
    revision: z.number().catch(0),
    updatedAt: z.string().catch(''),
  }),
  z.object({ type: z.literal('pong') }),
  z.object({
    type: z.literal('error'),
    message: z.string().catch('Realtime error'),
  }),
]);
type ServerMessage = z.infer<typeof ServerMessageSchema>;

const SOCKET_OPEN = 1;
/** Mirrors MAX_MESSAGE_BYTES in the realtime Worker's protocol. */
const MAX_SYNC_MESSAGE_BYTES = 64 * 1024;

function serializedSize(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).length;
}

function randomRoom(): string {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

/** Creates a URL-safe room id. */
export function createRoomId(): string {
  return randomRoom();
}

/** Builds the link encoded in the host QR; the key stays in the fragment. */
export function buildSyncUrl(
  appUrl: string,
  room: string,
  key: string,
): string {
  const url = new URL(appUrl);
  url.hash = new URLSearchParams({ sync: room, key }).toString();
  return url.toString();
}

/** Reads the room and encryption key from a sync link. */
export function parseSyncLink(value: string): SyncTarget | null {
  const text = value.trim();
  if (!text) return null;
  try {
    const url = new URL(text);
    const hash = new URLSearchParams(url.hash.replace(/^#/, ''));
    const parsed = SyncTargetSchema.safeParse({
      room: hash.get('sync') ?? url.searchParams.get('sync'),
      key: hash.get('key') ?? url.searchParams.get('key'),
    });
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Converts the Worker base URL to its WebSocket endpoint. */
export function syncSocketUrl(baseUrl: string, room: string): string {
  const url = new URL('/ws', baseUrl);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  url.searchParams.set('room', room);
  return url.toString();
}

function parseServerMessage(raw: unknown): ServerMessage | null {
  if (typeof raw !== 'string') return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  const parsed = ServerMessageSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

class RealtimeClient implements RealtimeSession {
  readonly room: string;

  private readonly options: RealtimeOptions;
  private socket: WebSocket | null = null;
  private currentStatus: RealtimeStatus = 'connecting';
  private closed = false;
  private initialSent = false;
  private pendingState: OKRState | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private attempts = 0;
  private keyPromise: Promise<CryptoKey> | null = null;
  private stateChain: Promise<void> = Promise.resolve();

  constructor(options: RealtimeOptions) {
    if (!ROOM_PATTERN.test(options.room)) {
      throw new Error('Invalid sync room');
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
    this.setStatus('closed');
    this.closeSocket();
  }

  private connect(): void {
    if (this.closed) return;
    this.clearReconnect();
    this.setStatus(this.attempts === 0 ? 'connecting' : 'reconnecting');
    const socket = this.options.socketFactory
      ? this.options.socketFactory(syncSocketUrl(this.options.url, this.room))
      : new WebSocket(syncSocketUrl(this.options.url, this.room));
    this.socket = socket;

    socket.addEventListener('open', () => {
      if (this.closed) return;
      this.attempts = 0;
      this.setStatus('connected');
      this.sendRaw({ type: 'hello', device: this.options.device });
      if (this.pendingState) this.flushState();
    });
    socket.addEventListener('message', (event) => {
      const message = parseServerMessage(
        typeof event.data === 'string' ? event.data : null,
      );
      if (!message) return;
      if (message.type === 'welcome' || message.type === 'peers') {
        this.options.onPeers?.(message.peers);
        if (message.type === 'welcome') {
          this.options.onVersion?.({
            revision: message.revision,
            updatedAt: message.updatedAt,
          });
          if (
            !this.initialSent &&
            this.options.initialState &&
            message.revision === 0
          ) {
            this.initialSent = true;
            this.pendingState = this.options.initialState;
            this.flushState();
          }
        }
      } else if (message.type === 'state') {
        void this.handleStateMessage(message);
      } else if (message.type === 'ack') {
        this.options.onVersion?.({
          revision: message.revision,
          updatedAt: message.updatedAt,
        });
      }
    });
    socket.addEventListener('close', () => this.scheduleReconnect(socket));
    socket.addEventListener('error', () => this.scheduleReconnect(socket));
  }

  private getKey(): Promise<CryptoKey> {
    this.keyPromise ??= importRoomKey(this.options.key);
    return this.keyPromise;
  }

  private async handleStateMessage(
    message: Extract<ServerMessage, { type: 'state' }>,
  ): Promise<void> {
    const meta = {
      revision: message.revision,
      updatedAt: message.updatedAt,
    };
    this.options.onVersion?.(meta);
    try {
      const key = await this.getKey();
      const state = await decryptState(key, message.payload);
      this.options.onState?.(state, meta);
    } catch (error) {
      this.options.onError?.(
        error instanceof Error ? error : new Error(String(error)),
      );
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
        const message = { type: 'state', payload } as const;
        if (serializedSize(message) > MAX_SYNC_MESSAGE_BYTES) {
          this.options.onError?.(
            new Error(
              'This room holds too much data for one sync message (64 KB). Delete old objectives or use a new room.',
            ),
          );
          return;
        }
        this.sendRaw(message);
      })
      .catch((error: unknown) => {
        this.options.onError?.(
          error instanceof Error ? error : new Error(String(error)),
        );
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
    this.setStatus('reconnecting');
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
export function createRealtimeSession(
  options: RealtimeOptions,
): RealtimeSession {
  return new RealtimeClient(options);
}

export type { OKRState };
