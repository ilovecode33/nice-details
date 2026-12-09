import type { LogLevel, LogRecord, LoggerPlugin } from "@ilovecode33/logger";
import { getOrCreateAnonymousDistinctId } from "./distinctId";
import {
  isLocalEnvironment,
  normalizeTelemetryEnvironment,
  resolveTelemetryEnvironment,
} from "./environment";
import { sanitizeContext } from "./sanitize";
import type { TelemetryEvent, TelemetryPluginOptions } from "./types";

const DEFAULT_CAPTURE_LEVELS: readonly LogLevel[] = ["error"];

/**
 * Creates a `@ilovecode33/logger` plugin that converts structured errors and
 * domain events into batched, sanitized `TelemetryEvent` payloads and delivers
 * them through the configured `TelemetryTransport`.
 */
export function createTelemetryPlugin(options: TelemetryPluginOptions): LoggerPlugin {
  const env =
    normalizeTelemetryEnvironment(options.env) ??
    options.env?.trim() ??
    resolveTelemetryEnvironment();
  const enabled = options.enabled ?? !isLocalEnvironment(env);
  const captureLevels = new Set<LogLevel>(options.captureLevels ?? DEFAULT_CAPTURE_LEVELS);
  const captureEvents = options.captureEvents ?? true;
  const sampleRate = Math.max(0, Math.min(1, options.sampleRate ?? 1));
  const sampleErrors = options.sampleErrors ?? false;
  const random = options.random ?? Math.random;
  const redactKeys = options.redactKeys ?? [];
  const batchSize = Math.max(1, options.batchSize ?? 10);
  const flushIntervalMs = options.flushIntervalMs ?? 5000;
  const maxQueueSize = Math.max(batchSize, options.maxQueueSize ?? 100);

  let cachedDistinctId: string | undefined;
  const resolveDistinctId = (): string => {
    if (typeof options.distinctId === "function") return options.distinctId();
    if (typeof options.distinctId === "string" && options.distinctId.length > 0) {
      return options.distinctId;
    }
    if (!cachedDistinctId) cachedDistinctId = getOrCreateAnonymousDistinctId();
    return cachedDistinctId;
  };

  const queue: TelemetryEvent[] = [];
  let timer: ReturnType<typeof setInterval> | undefined;
  let disposed = false;

  const flushQueue = async (useBeacon = false): Promise<void> => {
    if (queue.length === 0) return;
    const batch = queue.splice(0, queue.length);
    try {
      await options.transport.send(batch, { useBeacon });
    } catch (error) {
      options.onTransportError?.(error);
    }
  };

  const onPageHide = () => {
    void flushQueue(true);
  };
  const onVisibilityChange = () => {
    if (typeof document !== "undefined" && document.visibilityState === "hidden") {
      void flushQueue(true);
    }
  };

  if (enabled && flushIntervalMs > 0) {
    timer = setInterval(() => {
      void flushQueue(false);
    }, flushIntervalMs);
    const handle = timer as unknown as { unref?: () => void };
    handle.unref?.();
  }

  const shouldAttachUnload = enabled && (options.flushOnUnload ?? true);
  if (
    shouldAttachUnload &&
    typeof window !== "undefined" &&
    typeof window.addEventListener === "function"
  ) {
    window.addEventListener("pagehide", onPageHide);
  }
  if (
    shouldAttachUnload &&
    typeof document !== "undefined" &&
    typeof document.addEventListener === "function"
  ) {
    document.addEventListener("visibilitychange", onVisibilityChange);
  }

  return {
    name: "telemetry",
    onLog(record: LogRecord) {
      if (!enabled || disposed) return;

      const isError = Boolean(record.error) || record.level === "error";
      const isEvent = Boolean(record.event);
      const accepted = (isEvent && captureEvents) || isError || captureLevels.has(record.level);
      if (!accepted) return;

      if (sampleRate < 1 && (!isError || sampleErrors) && random() >= sampleRate) {
        return;
      }

      const sanitized = sanitizeContext(record.context, redactKeys);
      const telemetryEvent: TelemetryEvent = {
        event: isError ? "$exception" : (record.event ?? `log_${record.level}`),
        timestamp: record.timestamp,
        distinctId: resolveDistinctId(),
        properties: {
          app: options.app,
          env,
          ...(options.release ? { release: options.release } : {}),
          ...(record.namespace ? { namespace: record.namespace } : {}),
          level: record.level,
          message: record.message,
          ...sanitized,
        },
        ...(record.error ? { error: record.error } : {}),
      };

      if (queue.length >= maxQueueSize) {
        queue.shift();
      }
      queue.push(telemetryEvent);

      if (queue.length >= batchSize) {
        void flushQueue(false);
      }
    },
    async flush() {
      await flushQueue(false);
    },
    async dispose() {
      if (disposed) return;
      disposed = true;
      if (timer !== undefined) {
        clearInterval(timer);
        timer = undefined;
      }
      if (
        shouldAttachUnload &&
        typeof window !== "undefined" &&
        typeof window.removeEventListener === "function"
      ) {
        window.removeEventListener("pagehide", onPageHide);
      }
      if (
        shouldAttachUnload &&
        typeof document !== "undefined" &&
        typeof document.removeEventListener === "function"
      ) {
        document.removeEventListener("visibilitychange", onVisibilityChange);
      }
      await flushQueue(true);
    },
  };
}
