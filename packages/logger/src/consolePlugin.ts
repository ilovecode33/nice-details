import type { LogLevel, LogRecord, LoggerPlugin } from "./types";

export interface ConsoleSink {
  debug: (...args: unknown[]) => void;
  info: (...args: unknown[]) => void;
  warn: (...args: unknown[]) => void;
  error: (...args: unknown[]) => void;
}

export interface ConsolePluginOptions {
  /** Minimum severity printed to the console. Defaults to `"debug"`. */
  minLevel?: LogLevel;
  /** Custom console-compatible sink (useful in tests). Defaults to global `console`. */
  sink?: ConsoleSink;
}

/** Built-in console transport plugin for local development and server stdout logging. */
export function createConsolePlugin(options: ConsolePluginOptions = {}): LoggerPlugin {
  const sink: ConsoleSink = options.sink ?? console;
  return {
    name: "console",
    minLevel: options.minLevel ?? "debug",
    onLog(record: LogRecord) {
      const prefix = record.namespace ? `[${record.namespace}]` : "";
      const label = record.event ? `event:${record.event}` : record.message;
      const head = prefix ? `${prefix} ${label}` : label;
      const args: unknown[] = [head];
      if (Object.keys(record.context).length > 0) args.push(record.context);
      if (record.error) args.push(record.error);
      sink[record.level](...args);
    },
  };
}
