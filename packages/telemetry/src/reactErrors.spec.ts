import { describe, expect, test } from "vitest";
import { createLogger, type LogRecord } from "@ilovecode33/logger";
import { createReactErrorHandlers } from "./reactErrors";

describe("createReactErrorHandlers", () => {
  test("forwards React uncaught and caught errors with componentStack", () => {
    const records: LogRecord[] = [];
    const logger = createLogger({
      plugins: [{ name: "mem", onLog: (r) => records.push(r) }],
    });

    const handlers = createReactErrorHandlers(logger);
    handlers.onUncaughtError(new TypeError("render crash"), {
      componentStack: "\n    at App\n    at Root",
    });
    handlers.onCaughtError(new Error("boundary caught"), {});

    expect(records).toHaveLength(2);
    expect(records[0]).toMatchObject({
      level: "error",
      message: "React uncaught error",
      error: { name: "TypeError", message: "render crash" },
      context: {
        source: "react.uncaught",
        componentStack: "\n    at App\n    at Root",
      },
    });
    expect(records[1]).toMatchObject({
      level: "error",
      message: "React caught error",
      error: { name: "Error", message: "boundary caught" },
      context: { source: "react.caught" },
    });
  });
});
