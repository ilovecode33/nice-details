import type { RoomState, ShowerStatus, WsMessage } from "@ilovecode33/image-gallery-shared";
import type { ImageReadyEvent } from "@ilovecode33/image-gallery-shared";
import { isStaticManifestMode } from "./gallerySource";
import { appLogger } from "./telemetry";

export type WsRole = "shower" | "controller";

export interface WsHandlers {
  onState?: (state: RoomState) => void;
  onStatus?: (status: ShowerStatus) => void;
  onImagesChanged?: (reason: "add" | "delete" | "update") => void;
  onImageReady?: (payload: ImageReadyEvent) => void;
  onOpen?: () => void;
  onClose?: () => void;
}

/**
 * Small WebSocket client for the presentation room. Auto-reconnects with a
 * capped backoff so a display device survives a backend restart.
 */
export class RoomSocket {
  private socket: WebSocket | null = null;
  private retry = 0;
  private closed = false;
  private timer: number | undefined;

  constructor(
    private readonly role: WsRole,
    private readonly handlers: WsHandlers,
  ) {}

  connect(): void {
    // Static-manifest mode has no room backend; RoomContext defaults apply.
    if (isStaticManifestMode()) return;
    if (this.closed) return;
    const protocol = location.protocol === "https:" ? "wss:" : "ws:";
    const url = `${protocol}//${location.host}/api/ws?role=${this.role}`;
    const socket = new WebSocket(url);
    this.socket = socket;

    socket.addEventListener("open", () => {
      if (this.retry > 0) appLogger.info(`WebSocket reconnected after ${this.retry} attempt(s)`);
      this.retry = 0;
      this.handlers.onOpen?.();
      this.send({ type: "hello", role: this.role });
    });

    socket.addEventListener("message", (event) => {
      let message: WsMessage;
      try {
        message = JSON.parse(String(event.data)) as WsMessage;
      } catch {
        return;
      }
      if (message.type === "state") this.handlers.onState?.(message.payload);
      else if (message.type === "status") this.handlers.onStatus?.(message.payload);
      else if (message.type === "images-changed")
        this.handlers.onImagesChanged?.(message.payload?.reason ?? "update");
      else if (message.type === "image-ready") this.handlers.onImageReady?.(message.payload);
    });

    socket.addEventListener("close", () => {
      this.socket = null;
      appLogger.warn(`WebSocket closed (role=${this.role}), scheduling reconnect`);
      this.handlers.onClose?.();
      if (!this.closed) this.scheduleReconnect();
    });

    socket.addEventListener("error", () => {
      socket.close();
    });
  }

  private scheduleReconnect(): void {
    const delay = Math.min(15000, 1000 * 2 ** this.retry);
    this.retry += 1;
    this.timer = window.setTimeout(() => this.connect(), delay);
  }

  send(message: WsMessage): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(message));
    }
  }

  close(): void {
    this.closed = true;
    window.clearTimeout(this.timer);
    this.socket?.close();
    this.socket = null;
  }
}
