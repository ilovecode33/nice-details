import { describe, expect, test, vi } from "vitest";
import { createConsolePlugin } from "./consolePlugin";
import { createLogger } from "./createLogger";

describe("createConsolePlugin", () => {
  test("forwards records to matching console methods with namespace, context, and error", () => {
    const sink = {
      debug: vi.fn(),
      info: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
    };
    const logger = createLogger({
      level: "debug",
      namespace: "app",
      plugins: [createConsolePlugin({ sink })],
    });

    logger.debug("Booting");
    expect(sink.debug).toHaveBeenCalledWith("[app] Booting");

    logger.event("page_ready", { ms: 42 });
    expect(sink.info).toHaveBeenCalledWith("[app] event:page_ready", { ms: 42 });

    logger.error("Boom", new Error("failed"), { step: "init" });
    expect(sink.error).toHaveBeenCalledWith(
      "[app] Boom",
      { step: "init" },
      expect.objectContaining({ name: "Error", message: "failed" }),
    );
  });

  test("omits namespace bracket when no namespace is set", () => {
    const sink = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
    const logger = createLogger({ plugins: [createConsolePlugin({ sink })] });
    logger.warn("Low disk");
    expect(sink.warn).toHaveBeenCalledWith("Low disk");
  });
});
