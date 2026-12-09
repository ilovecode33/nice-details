import type { Logger } from "@ilovecode33/logger";

export interface GlobalErrorTarget {
  addEventListener: (type: string, listener: (event: unknown) => void) => void;
  removeEventListener: (type: string, listener: (event: unknown) => void) => void;
}

interface ErrorLikeEvent {
  error?: unknown;
  message?: string;
  filename?: string;
  lineno?: number;
  colno?: number;
}

interface RejectionLikeEvent {
  reason?: unknown;
}

/**
 * Attaches global `error` and `unhandledrejection` listeners to route uncaught
 * browser errors into a `@ilovecode33/logger` instance. Returns a `detach()`
 * cleanup function.
 */
export function attachGlobalErrorHandlers(
  logger: Logger,
  target: GlobalErrorTarget | undefined = typeof window !== "undefined" ? window : undefined,
): () => void {
  if (!target) return () => {};

  const onError = (raw: unknown) => {
    const event = (raw ?? {}) as ErrorLikeEvent;
    const message = event.message || "Uncaught error";
    const context: Record<string, unknown> = { source: "window.error" };
    if (event.filename) context.filename = event.filename;
    if (typeof event.lineno === "number") context.lineno = event.lineno;
    if (typeof event.colno === "number") context.colno = event.colno;
    logger.error(message, event.error ?? new Error(message), context);
  };

  const onRejection = (raw: unknown) => {
    const event = (raw ?? {}) as RejectionLikeEvent;
    const reason = event.reason ?? new Error("Unhandled promise rejection");
    const message = reason instanceof Error ? reason.message : "Unhandled promise rejection";
    logger.error(message, reason, { source: "unhandledrejection" });
  };

  target.addEventListener("error", onError);
  target.addEventListener("unhandledrejection", onRejection);

  return () => {
    target.removeEventListener("error", onError);
    target.removeEventListener("unhandledrejection", onRejection);
  };
}
