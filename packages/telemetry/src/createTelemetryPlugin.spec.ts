import { describe, expect, test, vi } from "vitest";
import { createLogger } from "@ilovecode33/logger";
import { createTelemetryPlugin } from "./createTelemetryPlugin";
import type { TelemetryEvent, TelemetryTransport } from "./types";

describe("createTelemetryPlugin", () => {
  test("acts as a logger plugin forwarding errors and structured events with redaction and batching", async () => {
    const sent: TelemetryEvent[][] = [];
    const transport: TelemetryTransport = {
      name: "memory",
      send(events) {
        sent.push([...events]);
      },
    };

    const plugin = createTelemetryPlugin({
      app: "okr-web",
      env: "production",
      release: "1.2.3",
      distinctId: "anon_fixed",
      batchSize: 2,
      flushIntervalMs: 0,
      flushOnUnload: false,
      transport,
    });

    const logger = createLogger({
      level: "debug",
      namespace: "sync",
      now: () => new Date("2026-12-09T14:00:00.000Z"),
      plugins: [plugin],
    });

    // Plain info/debug logs are ignored by default captureLevels: ["error"]
    logger.debug("noise");
    logger.info("ordinary info");
    expect(sent).toHaveLength(0);

    // Structured event queues 1 item (below batchSize: 2)
    logger.event("okr_created", { quarter: "2026-Q4", roomKey: "secret-key" });
    expect(sent).toHaveLength(0);

    // Error pushes batch to 2 and triggers automatic flush
    logger.error("Sync failed", new Error("offline"), { retries: 2 });
    await Promise.resolve();
    expect(sent).toHaveLength(1);
    expect(sent[0]).toHaveLength(2);
    expect(sent[0]?.[0]).toMatchObject({
      event: "okr_created",
      distinctId: "anon_fixed",
      properties: {
        app: "okr-web",
        env: "production",
        release: "1.2.3",
        namespace: "sync",
        quarter: "2026-Q4",
        roomKey: "[REDACTED]",
      },
    });
    expect(sent[0]?.[1]).toMatchObject({
      event: "$exception",
      error: { name: "Error", message: "offline" },
      properties: { retries: 2 },
    });

    await logger.dispose();
  });

  test("respects enabled: false, sampling, maxQueueSize, timer flush, and onTransportError", async () => {
    vi.useFakeTimers();
    try {
      const disabledSend = vi.fn();
      const disabledLogger = createLogger({
        plugins: [
          createTelemetryPlugin({
            app: "blog",
            enabled: false,
            flushIntervalMs: 0,
            flushOnUnload: false,
            transport: { name: "mock", send: disabledSend },
          }),
        ],
      });
      disabledLogger.error("ignored");
      await disabledLogger.flush();
      expect(disabledSend).not.toHaveBeenCalled();

      const onTransportError = vi.fn();
      const batches: TelemetryEvent[][] = [];
      const transport: TelemetryTransport = {
        name: "flaky",
        send(events) {
          if (events[0]?.event === "fail_me") throw new Error("network down");
          batches.push([...events]);
        },
      };

      const logger = createLogger({
        plugins: [
          createTelemetryPlugin({
            app: "ui-landing",
            batchSize: 2,
            maxQueueSize: 2,
            flushIntervalMs: 1000,
            flushOnUnload: false,
            sampleRate: 0.5,
            random: () => 0.8,
            transport,
            onTransportError,
          }),
        ],
      });

      // Sampled out non-error event (0.8 >= 0.5)
      logger.event("dropped_event");
      // Error bypasses sampling because sampleErrors defaults to false
      logger.error("kept_error", new Error("boom"));
      await vi.advanceTimersByTimeAsync(1000);
      expect(batches).toHaveLength(1);
      expect(batches[0]?.[0]?.event).toBe("$exception");

      // Transport errors are isolated
      const failingLogger = createLogger({
        plugins: [
          createTelemetryPlugin({
            app: "ui-landing",
            batchSize: 10,
            flushIntervalMs: 0,
            flushOnUnload: false,
            transport,
            onTransportError,
          }),
        ],
      });
      failingLogger.event("fail_me");
      await failingLogger.flush();
      expect(onTransportError).toHaveBeenCalledTimes(1);

      await logger.dispose();
      await failingLogger.dispose();
    } finally {
      vi.useRealTimers();
    }
  });

  test("disables telemetry by default in local environments and tags staging/production", async () => {
    const localSend = vi.fn();
    const localLogger = createLogger({
      plugins: [
        createTelemetryPlugin({
          app: "okr-web",
          env: "local",
          flushIntervalMs: 0,
          flushOnUnload: false,
          transport: { name: "mock", send: localSend },
        }),
      ],
    });
    localLogger.error("local error", new Error("dev bug"));
    localLogger.event("local_click");
    await localLogger.flush();
    expect(localSend).not.toHaveBeenCalled();

    const stagingEvents: TelemetryEvent[] = [];
    const stagingLogger = createLogger({
      plugins: [
        createTelemetryPlugin({
          app: "okr-web",
          env: "preview",
          batchSize: 1,
          flushIntervalMs: 0,
          flushOnUnload: false,
          transport: {
            name: "memory",
            send(events) {
              stagingEvents.push(...events);
            },
          },
        }),
      ],
    });
    stagingLogger.event("preview_loaded");
    await stagingLogger.flush();
    expect(stagingEvents).toHaveLength(1);
    expect(stagingEvents[0]?.properties.env).toBe("staging");
  });
});
