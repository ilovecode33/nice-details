import { shouldLog } from "./levels";
import { serializeError } from "./serializeError";
import type { LogContext, LogLevel, LogRecord, Logger, LoggerOptions, LoggerPlugin } from "./types";

interface LoggerCore {
  level: LogLevel;
  plugins: Map<string, LoggerPlugin>;
  now: () => Date;
  onPluginError?: (pluginName: string, error: unknown) => void;
}

function isPlainContext(value: unknown): value is LogContext {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  if (value instanceof Error) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function dispatchToPlugins(core: LoggerCore, record: LogRecord): void {
  if (!shouldLog(record.level, core.level)) return;
  for (const plugin of core.plugins.values()) {
    if (plugin.minLevel && !shouldLog(record.level, plugin.minLevel)) continue;
    try {
      plugin.onLog(record);
    } catch (error) {
      core.onPluginError?.(plugin.name, error);
    }
  }
}

function buildLogger(core: LoggerCore, namespace?: string, baseContext: LogContext = {}): Logger {
  const emit = (
    level: LogLevel,
    message: string,
    context?: LogContext,
    error?: unknown,
    event?: string,
  ): void => {
    const mergedContext: LogContext = context ? { ...baseContext, ...context } : { ...baseContext };
    const record: LogRecord = {
      level,
      message,
      timestamp: core.now().toISOString(),
      context: mergedContext,
      ...(namespace ? { namespace } : {}),
      ...(error !== undefined ? { error: serializeError(error) } : {}),
      ...(event ? { event } : {}),
    };
    dispatchToPlugins(core, record);
  };

  return {
    debug(message, context) {
      emit("debug", message, context);
    },
    info(message, context) {
      emit("info", message, context);
    },
    warn(message, context) {
      emit("warn", message, context);
    },
    error(message, errorOrContext, context) {
      if (errorOrContext === undefined) {
        emit("error", message, context);
      } else if (context === undefined && isPlainContext(errorOrContext)) {
        emit("error", message, errorOrContext);
      } else {
        emit("error", message, context, errorOrContext);
      }
    },
    event(name, context) {
      emit("info", name, context, undefined, name);
    },
    log(level, message, context, error) {
      emit(level, message, context, error);
    },
    child(childNamespace, childContext) {
      const nextNamespace = namespace ? `${namespace}:${childNamespace}` : childNamespace;
      const nextContext = childContext ? { ...baseContext, ...childContext } : { ...baseContext };
      return buildLogger(core, nextNamespace, nextContext);
    },
    use(plugin) {
      core.plugins.set(plugin.name, plugin);
      return () => {
        if (core.plugins.get(plugin.name) === plugin) {
          core.plugins.delete(plugin.name);
        }
      };
    },
    remove(pluginName) {
      return core.plugins.delete(pluginName);
    },
    setLevel(level) {
      core.level = level;
    },
    async flush() {
      const tasks: Promise<void>[] = [];
      for (const plugin of core.plugins.values()) {
        if (!plugin.flush) continue;
        tasks.push(
          Promise.resolve()
            .then(() => plugin.flush?.())
            .catch((error) => {
              core.onPluginError?.(plugin.name, error);
            }),
        );
      }
      await Promise.all(tasks);
    },
    async dispose() {
      const entries = [...core.plugins.values()];
      core.plugins.clear();
      const tasks: Promise<void>[] = [];
      for (const plugin of entries) {
        if (!plugin.dispose) continue;
        tasks.push(
          Promise.resolve()
            .then(() => plugin.dispose?.())
            .catch((error) => {
              core.onPluginError?.(plugin.name, error);
            }),
        );
      }
      await Promise.all(tasks);
    },
  };
}

/** Creates a structured logger with pluggable transports (`LoggerPlugin`). */
export function createLogger(options: LoggerOptions = {}): Logger {
  const plugins = new Map<string, LoggerPlugin>();
  for (const plugin of options.plugins ?? []) {
    plugins.set(plugin.name, plugin);
  }
  const core: LoggerCore = {
    level: options.level ?? "info",
    plugins,
    now: options.now ?? (() => new Date()),
    onPluginError: options.onPluginError,
  };
  return buildLogger(core, options.namespace, options.context);
}
