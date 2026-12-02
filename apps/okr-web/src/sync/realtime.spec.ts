import { describe, expect, test, vi } from "vitest";
import { createSampleState } from "@ilovecode33/okr-shared";
import { createRoomKey, encryptState, importRoomKey } from "./crypto";
import {
  buildSyncUrl,
  createRealtimeSession,
  createRoomId,
  parseSyncLink,
  syncSocketUrl,
} from "./realtime";

const room = "abcdefghijklmnop";
const key = "A".repeat(43);

class FakeWebSocket {
  static readonly OPEN = 1;
  readyState = 0;
  sent: string[] = [];
  closed = false;
  private listeners = new Map<string, Array<(event: { data?: unknown }) => void>>();

  addEventListener(type: string, cb: (event: { data?: unknown }) => void) {
    const list = this.listeners.get(type) ?? [];
    list.push(cb);
    this.listeners.set(type, list);
  }

  send(data: string) {
    this.sent.push(data);
  }

  close() {
    this.closed = true;
    this.readyState = 3;
  }

  emitOpen() {
    this.readyState = 1;
    this.emit("open", {});
  }

  emitMessage(data: unknown) {
    this.emit("message", { data });
  }

  emitClose() {
    this.readyState = 3;
    this.emit("close", {});
  }

  private emit(type: string, event: { data?: unknown }) {
    for (const cb of this.listeners.get(type) ?? []) cb(event);
  }
}

describe("realtime helpers", () => {
  test("creates URL-safe room ids", () => {
    const id = createRoomId();
    expect(id).toMatch(/^[A-Za-z0-9_-]{16,64}$/);
    expect(createRoomId()).not.toBe(id);
  });

  test("builds and parses room links with the key in the fragment", () => {
    const link = buildSyncUrl("https://app.example/okr", room, key);
    expect(link).toContain(`#sync=${room}&key=${key}`);
    expect(parseSyncLink(link)).toEqual({ room, key });
    expect(parseSyncLink("https://app.example/okr")).toBeNull();
    expect(parseSyncLink(`https://app.example/okr#sync=${room}`)).toBeNull();
    expect(parseSyncLink(`https://app.example/okr?sync=${room}&key=${key}`)).toEqual({ room, key });
    expect(parseSyncLink("")).toBeNull();
    expect(parseSyncLink("not a url")).toBeNull();
  });

  test("builds secure WebSocket endpoints", () => {
    expect(syncSocketUrl("https://sync.example", "room")).toBe("wss://sync.example/ws?room=room");
    expect(syncSocketUrl("http://localhost:8787", "room")).toBe("ws://localhost:8787/ws?room=room");
  });

  test("rejects invalid room ids on session creation", () => {
    expect(() =>
      createRealtimeSession({
        url: "https://sync.example",
        room: "bad",
        key,
        device: "Mac",
      }),
    ).toThrow("Invalid sync room");
  });

  test("handshakes, encrypts/decrypts state, handles acks, reconnects, and closes", async () => {
    vi.useFakeTimers();
    const sockets: FakeWebSocket[] = [];
    const statuses: string[] = [];
    const versions: Array<{ revision: number; updatedAt: string | null }> = [];
    const peerLists: unknown[] = [];
    const receivedStates: unknown[] = [];
    const errors: Error[] = [];

    const roomKey = createRoomKey();
    const sample = createSampleState();

    const session = createRealtimeSession({
      url: "https://sync.example",
      room,
      key: roomKey,
      device: "Workstation",
      initialState: sample,
      socketFactory: () => {
        const ws = new FakeWebSocket();
        sockets.push(ws);
        return ws as unknown as WebSocket;
      },
      onStatus: (status) => statuses.push(status),
      onVersion: (meta) => versions.push(meta),
      onPeers: (peers) => peerLists.push(peers),
      onState: (state) => receivedStates.push(state),
      onError: (error) => errors.push(error),
    });

    expect(session.status).toBe("connecting");
    const first = sockets[0];
    first.emitOpen();
    expect(session.status).toBe("connected");
    expect(JSON.parse(first.sent[0])).toEqual({ type: "hello", device: "Workstation" });

    first.emitMessage(
      JSON.stringify({
        type: "welcome",
        room,
        peers: [{ id: "p1", device: "Workstation" }],
        revision: 0,
        updatedAt: null,
      }),
    );

    await vi.waitFor(() => expect(first.sent.length).toBe(2));
    const pushed = JSON.parse(first.sent[1]) as {
      type: string;
      payload: { iv: string; data: string };
    };
    expect(pushed.type).toBe("state");

    const cryptoKey = await importRoomKey(roomKey);
    const remotePayload = await encryptState(cryptoKey, { ...sample, version: 2 });
    first.emitMessage(
      JSON.stringify({
        type: "state",
        payload: remotePayload,
        revision: 3,
        updatedAt: "2026-12-02T00:00:00.000Z",
      }),
    );
    await vi.waitFor(() => expect(receivedStates.length).toBe(1));

    first.emitMessage(
      JSON.stringify({
        type: "ack",
        revision: 4,
        updatedAt: "2026-12-02T00:01:00.000Z",
      }),
    );
    first.emitMessage("not-json");
    expect(versions.at(-1)).toEqual({ revision: 4, updatedAt: "2026-12-02T00:01:00.000Z" });
    expect(peerLists.length).toBe(1);
    expect(errors).toEqual([]);

    first.emitClose();
    expect(session.status).toBe("reconnecting");
    vi.advanceTimersByTime(1000);
    expect(sockets.length).toBe(2);

    session.close();
    expect(session.status).toBe("closed");
    expect(statuses).toEqual(["connected", "reconnecting", "closed"]);
    vi.useRealTimers();
  });
});
