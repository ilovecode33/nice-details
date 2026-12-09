export { createConsolePlugin } from "./consolePlugin";
export type { ConsolePluginOptions, ConsoleSink } from "./consolePlugin";
export { createLogger } from "./createLogger";
export { LOG_LEVEL_WEIGHT, shouldLog } from "./levels";
export { serializeError } from "./serializeError";
export type {
  LogContext,
  LogLevel,
  LogRecord,
  Logger,
  LoggerOptions,
  LoggerPlugin,
  SerializedError,
} from "./types";
