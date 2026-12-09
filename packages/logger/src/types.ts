/** Severity levels ordered from most verbose to most critical. */
export type LogLevel = "debug" | "info" | "warn" | "error";

/** Arbitrary structured key-value metadata attached to a log record. */
export type LogContext = Record<string, unknown>;

/** Plain-object representation of an error suitable for transports and JSON serialization. */
export interface SerializedError {
  name: string;
  message: string;
  stack?: string;
  cause?: SerializedError;
}

/** Normalized log record dispatched to every registered `LoggerPlugin`. */
export interface LogRecord {
  level: LogLevel;
  message: string;
  timestamp: string;
  namespace?: string;
  context: LogContext;
  error?: SerializedError;
  /** Optional structured domain event name emitted via `logger.event()`. */
  event?: string;
}

/**
 * Extension point for `@ilovecode33/logger`. Plugins receive normalized
 * `LogRecord` entries and may forward them to the console, telemetry backends,
 * or custom sinks.
 */
export interface LoggerPlugin {
  /** Unique plugin identifier used by `logger.remove(name)` and error reporting. */
  readonly name: string;
  /** Optional minimum severity accepted by this plugin. */
  readonly minLevel?: LogLevel;
  /** Called synchronously for every log record passing both logger and plugin level filters. */
  onLog: (record: LogRecord) => void;
  /** Flushes any buffered records to their destination. */
  flush?: () => Promise<void> | void;
  /** Releases timers, listeners, or transport resources when the logger shuts down. */
  dispose?: () => Promise<void> | void;
}

export interface LoggerOptions {
  /** Minimum severity emitted by this logger. Defaults to `"info"`. */
  level?: LogLevel;
  /** Optional namespace prefix (e.g. `"okr-web"` or `"sync"`). */
  namespace?: string;
  /** Default structured fields merged into every log record. */
  context?: LogContext;
  /** Initial plugins registered on the logger. */
  plugins?: readonly LoggerPlugin[];
  /** Clock provider for deterministic timestamps. Defaults to `() => new Date()`. */
  now?: () => Date;
  /** Invoked when a plugin throws inside `onLog`, `flush`, or `dispose`. */
  onPluginError?: (pluginName: string, error: unknown) => void;
}

export interface Logger {
  debug: (message: string, context?: LogContext) => void;
  info: (message: string, context?: LogContext) => void;
  warn: (message: string, context?: LogContext) => void;
  /** Logs an error with either `(message, error, context?)` or `(message, context?)`. */
  error: (message: string, errorOrContext?: unknown, context?: LogContext) => void;
  /** Emits a named structured domain event at `"info"` level. */
  event: (name: string, context?: LogContext) => void;
  /** Emits a record at an explicit severity level. */
  log: (level: LogLevel, message: string, context?: LogContext, error?: unknown) => void;
  /** Creates a child logger sharing the root plugin registry with a scoped namespace and context. */
  child: (namespace: string, context?: LogContext) => Logger;
  /** Registers (or replaces by `plugin.name`) a plugin on the shared root registry. */
  use: (plugin: LoggerPlugin) => () => void;
  /** Unregisters a plugin by name; returns `true` if removed. */
  remove: (pluginName: string) => boolean;
  /** Updates the minimum severity level on the shared root logger. */
  setLevel: (level: LogLevel) => void;
  /** Flushes all registered plugins. */
  flush: () => Promise<void>;
  /** Disposes all registered plugins and clears the plugin registry. */
  dispose: () => Promise<void>;
}
