import type { LogLevel, SerializedError } from "@ilovecode33/logger";

/** Canonical deployment environment attached to every telemetry event. */
export type TelemetryEnvironment = "local" | "staging" | "production";

/** Normalized event handed to a `TelemetryTransport` for delivery. */
export interface TelemetryEvent {
  /** Event name (e.g. `"$exception"` for errors or a custom domain event name). */
  event: string;
  /** ISO 8601 timestamp. */
  timestamp: string;
  /** Anonymous or caller-supplied identifier for grouping events. */
  distinctId: string;
  /** Sanitized properties including `app`, `env`, `release`, `level`, and context fields. */
  properties: Record<string, unknown>;
  /** Serialized error payload when this event represents an exception. */
  error?: SerializedError;
}

/** Delivery backend for `@ilovecode33/telemetry` (e.g. PostHog HTTP transport or custom endpoint). */
export interface TelemetryTransport {
  readonly name: string;
  /** Delivers a batch of events. `useBeacon` is `true` during page unload flushes. */
  send: (
    events: readonly TelemetryEvent[],
    options?: { useBeacon?: boolean },
  ) => Promise<void> | void;
}

export interface PostHogTransportOptions {
  /** PostHog project API token (`phc_...`). Empty/omitted disables network calls safely. */
  apiKey?: string;
  /** Ingestion host or reverse-proxy URL (e.g. `"https://us.i.posthog.com"`). */
  host?: string;
  /** Custom `fetch` implementation for testing or non-global runtimes. */
  fetchImpl?: typeof fetch;
  /** Custom beacon function for testing unload flushes. */
  sendBeaconImpl?: (url: string, data: BodyInit) => boolean;
}

export interface TelemetryPluginOptions {
  /** Application identifier attached to every event (e.g. `"okr-web"`, `"blog"`, `"ui-landing"`). */
  app: string;
  /**
   * Deployment environment (`"local"`, `"staging"`, or `"production"`).
   * When omitted, resolved via `resolveTelemetryEnvironment()`.
   * `"local"` (and aliases like `"development"`) disables telemetry by default unless `enabled: true` is passed.
   */
  env?: TelemetryEnvironment | (string & {});
  /** Application release version (e.g. `PUBLIC_APP_VERSION`). */
  release?: string;
  /** Delivery transport (such as `createPostHogTransport(...)`). */
  transport: TelemetryTransport;
  /** Master switch; defaults to `false` in `"local"` environments and `true` in `"staging"` / `"production"`. */
  enabled?: boolean;
  /** Log severities forwarded even without an explicit `event` name. Defaults to `["error"]`. */
  captureLevels?: readonly LogLevel[];
  /** Whether structured `logger.event(...)` calls are forwarded. Defaults to `true`. */
  captureEvents?: boolean;
  /** Optional sampling rate in `[0, 1]` for non-error events (errors are always captured unless `sampleErrors` is true). Defaults to `1`. */
  sampleRate?: number;
  /** Apply `sampleRate` to errors as well. Defaults to `false`. */
  sampleErrors?: boolean;
  /** Custom RNG for deterministic sampling tests. Defaults to `Math.random`. */
  random?: () => number;
  /** Explicit distinct ID or generator; defaults to an anonymous per-session UUID. */
  distinctId?: string | (() => string);
  /** Extra key patterns redacted before leaving the device. */
  redactKeys?: readonly string[];
  /** Flush once the queue reaches this size. Defaults to `10`. */
  batchSize?: number;
  /** Periodic flush interval in milliseconds (`0` disables timer). Defaults to `5000`. */
  flushIntervalMs?: number;
  /** Maximum queued events kept in memory before dropping oldest entries. Defaults to `100`. */
  maxQueueSize?: number;
  /** Register browser `pagehide` / `visibilitychange` auto-flush listeners when available. Defaults to `true`. */
  flushOnUnload?: boolean;
  /** Called if the underlying transport throws or rejects. */
  onTransportError?: (error: unknown) => void;
}
