import { describe, expect, it, vi } from "vitest";
import worker, { type Env } from "./index";

const ctx = { waitUntil: vi.fn() } as unknown as ExecutionContext;

function envWithSyncRoom(syncRoom: unknown): Env {
  return { SYNC_ROOM: syncRoom } as Env;
}

describe("okr-realtime worker", () => {
  it("answers health and rejects non-upgrade or disallowed-origin requests", async () => {
    const env = envWithSyncRoom({ idFromName: vi.fn(), get: vi.fn() });
    const health = await worker.fetch(new Request("https://sync.test/health"), env, ctx);
    expect(health.status).toBe(200);

    const noUpgrade = await worker.fetch(new Request("https://sync.test/ws"), env, ctx);
    expect(noUpgrade.status).toBe(426);

    const badOrigin = await worker.fetch(
      new Request(`https://sync.test/ws?room=${"a".repeat(32)}`, {
        headers: { Upgrade: "websocket", Origin: "https://evil.example" },
      }),
      env,
      ctx,
    );
    expect(badOrigin.status).toBe(403);
  });

  it("logs and rethrows when room routing throws", async () => {
    const env = envWithSyncRoom({
      idFromName: () => {
        throw new Error("do unavailable");
      },
      get: vi.fn(),
    });
    const request = new Request(`https://sync.test/ws?room=${"a".repeat(32)}`, {
      headers: { Upgrade: "websocket", Origin: "http://localhost:3000" },
    });
    await expect(worker.fetch(request, env, ctx)).rejects.toThrow("do unavailable");
  });
});
