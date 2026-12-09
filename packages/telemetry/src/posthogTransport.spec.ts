import { describe, expect, test, vi } from "vitest";
import { createPostHogTransport } from "./posthogTransport";
import type { TelemetryEvent } from "./types";

const sampleErrorEvent: TelemetryEvent = {
  event: "$exception",
  timestamp: "2026-12-09T14:00:00.000Z",
  distinctId: "anon_1",
  properties: { app: "okr-web", env: "production", level: "error", message: "Sync failed" },
  error: {
    name: "TypeError",
    message: "Cannot read property",
    stack: "TypeError: Cannot read property\n    at sync.ts:12:3",
  },
};

describe("createPostHogTransport", () => {
  test("no-ops safely when apiKey is missing or batch is empty", async () => {
    const fetchImpl = vi.fn();
    const transport = createPostHogTransport({
      apiKey: "",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    await transport.send([sampleErrorEvent]);
    expect(fetchImpl).not.toHaveBeenCalled();

    const active = createPostHogTransport({
      apiKey: "phc_test",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    await active.send([]);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  test("posts formatted PostHog batch payload with $exception_list to configured host", async () => {
    const fetchImpl = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) =>
        new Response(JSON.stringify({ status: 1 }), { status: 200 }),
    );
    const transport = createPostHogTransport({
      apiKey: "phc_test",
      host: "https://telemetry.example.com///",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    await transport.send([sampleErrorEvent]);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe("https://telemetry.example.com/batch/");
    expect(init?.method).toBe("POST");
    const body = JSON.parse(String(init?.body));
    expect(body.api_key).toBe("phc_test");
    expect(body.batch[0].event).toBe("$exception");
    expect(body.batch[0].properties.$exception_list[0]).toMatchObject({
      type: "TypeError",
      value: "Cannot read property",
    });
    expect(body.batch[0].properties.distinct_id).toBe("anon_1");
  });

  test("uses sendBeacon during unload flushes and falls back to fetch when beacon returns false", async () => {
    const sendBeaconImpl = vi.fn(() => true);
    const fetchImpl = vi.fn(async () => new Response("", { status: 200 }));
    const transport = createPostHogTransport({
      apiKey: "phc_test",
      sendBeaconImpl,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    await transport.send([sampleErrorEvent], { useBeacon: true });
    expect(sendBeaconImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl).not.toHaveBeenCalled();

    sendBeaconImpl.mockReturnValueOnce(false);
    await transport.send([sampleErrorEvent], { useBeacon: true });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  test("throws on non-OK HTTP responses", async () => {
    const fetchImpl = vi.fn(async () => new Response("bad", { status: 500 }));
    const transport = createPostHogTransport({
      apiKey: "phc_test",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    await expect(transport.send([sampleErrorEvent])).rejects.toThrow("HTTP 500");
  });
});
