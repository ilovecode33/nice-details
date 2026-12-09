import { describe, expect, test } from "vitest";
import { createLogger, type LogRecord } from "@ilovecode33/logger";
import { attachGlobalErrorHandlers, type GlobalErrorTarget } from "./globalErrors";

describe("attachGlobalErrorHandlers", () => {
  test("routes window error and unhandledrejection events to logger and detaches cleanly", () => {
    const listeners = new Map<string, Set<(event: unknown) => void>>();
    const target: GlobalErrorTarget = {
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type)?.add(fn);
      },
      removeEventListener(type, fn) {
        listeners.get(type)?.delete(fn);
      },
    };

    const records: LogRecord[] = [];
    const logger = createLogger({
      plugins: [{ name: "capture", onLog: (record) => records.push(record) }],
    });

    const detach = attachGlobalErrorHandlers(logger, target);
    for (const fn of listeners.get("error") ?? []) {
      fn({
        message: "Script error",
        error: new ReferenceError("x is not defined"),
        filename: "app.js",
        lineno: 10,
        colno: 4,
      });
    }
    for (const fn of listeners.get("unhandledrejection") ?? []) {
      fn({ reason: new Error("Rejected fetch") });
    }

    expect(records).toHaveLength(2);
    expect(records[0]).toMatchObject({
      level: "error",
      message: "Script error",
      error: { name: "ReferenceError", message: "x is not defined" },
      context: { source: "window.error", filename: "app.js", lineno: 10, colno: 4 },
    });
    expect(records[1]).toMatchObject({
      level: "error",
      message: "Rejected fetch",
      error: { name: "Error", message: "Rejected fetch" },
      context: { source: "unhandledrejection" },
    });

    detach();
    expect(listeners.get("error")?.size).toBe(0);
    expect(listeners.get("unhandledrejection")?.size).toBe(0);

    // No-op when no target exists (e.g. Node/Worker without window)
    expect(() => attachGlobalErrorHandlers(logger, undefined)()).not.toThrow();
  });
});
