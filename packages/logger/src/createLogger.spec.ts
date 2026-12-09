import { describe, expect, test, vi } from "vitest";
import { createLogger } from "./createLogger";
import type { LogRecord, LoggerPlugin } from "./types";

describe("createLogger", () => {
  test("dispatches records to plugins, respects logger & plugin levels, and scopes child loggers", () => {
    const allRecords: LogRecord[] = [];
    const errorOnlyRecords: LogRecord[] = [];

    const allPlugin: LoggerPlugin = {
      name: "all",
      onLog: (record) => allRecords.push(record),
    };
    const errorPlugin: LoggerPlugin = {
      name: "errors",
      minLevel: "error",
      onLog: (record) => errorOnlyRecords.push(record),
    };

    const logger = createLogger({
      level: "info",
      namespace: "okr",
      context: { app: "okr-web" },
      now: () => new Date("2026-12-09T12:00:00.000Z"),
      plugins: [allPlugin, errorPlugin],
    });

    logger.debug("ignored");
    expect(allRecords).toHaveLength(0);

    logger.info("ready", { count: 2 });
    expect(allRecords).toHaveLength(1);
    expect(allRecords[0]).toEqual({
      level: "info",
      message: "ready",
      timestamp: "2026-12-09T12:00:00.000Z",
      namespace: "okr",
      context: { app: "okr-web", count: 2 },
    });
    expect(errorOnlyRecords).toHaveLength(0);

    const child = logger.child("sync", { room: "r1" });
    child.error("disconnected", new Error("closed"), { code: 1006 });
    expect(errorOnlyRecords).toHaveLength(1);
    expect(errorOnlyRecords[0]).toMatchObject({
      level: "error",
      message: "disconnected",
      namespace: "okr:sync",
      context: { app: "okr-web", room: "r1", code: 1006 },
      error: { name: "Error", message: "closed" },
    });

    // Context-only error overload
    child.error("missing key", { key: "k1" });
    expect(errorOnlyRecords[1]?.error).toBeUndefined();
    expect(errorOnlyRecords[1]?.context).toMatchObject({ key: "k1" });

    // Bare error message with no second argument
    child.error("bare");
    expect(errorOnlyRecords[2]?.error).toBeUndefined();

    // Dynamic level change applies to child too
    logger.setLevel("debug");
    child.log("debug", "verbose");
    expect(allRecords.at(-1)?.level).toBe("debug");
  });

  test("isolates failing plugins and supports use, remove, flush, and dispose", async () => {
    const onPluginError = vi.fn();
    const flushed = vi.fn();
    const disposed = vi.fn();
    const received: LogRecord[] = [];

    const badPlugin: LoggerPlugin = {
      name: "bad",
      onLog() {
        throw new Error("plugin crash");
      },
      async flush() {
        throw new Error("flush crash");
      },
      async dispose() {
        throw new Error("dispose crash");
      },
    };
    const goodPlugin: LoggerPlugin = {
      name: "good",
      onLog: (record) => received.push(record),
      flush: flushed,
      dispose: disposed,
    };

    const logger = createLogger({ onPluginError });
    const detachBad = logger.use(badPlugin);
    logger.use(goodPlugin);

    logger.warn("still works");
    expect(received).toHaveLength(1);
    expect(onPluginError).toHaveBeenCalledWith("bad", expect.any(Error));

    await logger.flush();
    expect(flushed).toHaveBeenCalledTimes(1);
    expect(onPluginError).toHaveBeenCalledWith("bad", expect.any(Error));

    expect(logger.remove("nonexistent")).toBe(false);
    await logger.dispose();
    expect(disposed).toHaveBeenCalledTimes(1);

    // Calling detach after dispose is a safe no-op
    detachBad();
    logger.info("after dispose");
    expect(received).toHaveLength(1);
  });
});
