import { describe, expect, it, vi } from "vitest";
import { createServerLogger } from "./serverLogger";
import type { TelemetryEvent, TelemetryTransport } from "./types";

function captureTransport() {
  const sent: TelemetryEvent[][] = [];
  const transport: TelemetryTransport = {
    name: "capture",
    send: vi.fn(async (events) => {
      sent.push(events);
    }),
  };
  return { transport, sent };
}

describe("createServerLogger", () => {
  it("forwards errors to the transport with the stable service distinct ID", async () => {
    const { transport, sent } = captureTransport();
    const logger = createServerLogger({
      namespace: "billing",
      apiKey: "phc_test",
      environment: "production",
      transport,
    });
    logger.error("charge failed", new Error("boom"), { pathname: "/charge" });
    await vi.waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toHaveLength(1);
    expect(sent[0][0].distinctId).toBe("billing-worker");
    expect(sent[0][0].properties.app).toBe("billing");
  });

  it("registers flushes with waitUntil when provided", async () => {
    const { transport, sent } = captureTransport();
    const waitUntil = vi.fn();
    const logger = createServerLogger({
      namespace: "billing",
      apiKey: "phc_test",
      environment: "production",
      transport,
      waitUntil,
    });
    logger.error("boom", new Error("x"));
    await vi.waitFor(() => expect(sent).toHaveLength(1));
    expect(waitUntil).toHaveBeenCalledTimes(1);
  });

  it("disables forwarding in the local environment", async () => {
    const { transport, sent } = captureTransport();
    const logger = createServerLogger({
      namespace: "billing",
      apiKey: "phc_test",
      environment: "local",
      transport,
    });
    logger.error("boom", new Error("x"));
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(sent).toHaveLength(0);
  });

  it("no-ops without an API key (no network call)", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    try {
      const logger = createServerLogger({ namespace: "billing", environment: "production" });
      logger.error("boom", new Error("x"));
      await new Promise((resolve) => setTimeout(resolve, 10));
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
