/**
 * Frontend logger with levels and automatic batch reporting to the backend.
 *
 * - levels: debug < info < warn < error (set VITE_LOG_LEVEL or window.__LOG_LEVEL)
 * - console output respects the level; reports are batched and sent to
 *   POST /api/logs where they are re-emitted through the Rust tracing pipeline
 *   (so frontend and backend logs land in the same rotating files)
 * - bounded queue + flush interval means logging can never grow memory without
 *   limit or flood the backend
 */

export type LogLevel = "debug" | "info" | "warn" | "error";

const LEVEL_NUM: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };
const MAX_QUEUE = 100;
const FLUSH_MS = 5000;
const ENDPOINT = "/api/logs";

interface Entry {
  level: LogLevel;
  message: string;
  source?: string;
  ts: number;
}

declare global {
  interface Window {
    __LOG_LEVEL?: string;
  }
}

function configuredLevel(): LogLevel {
  const raw =
    (typeof window !== "undefined" && window.__LOG_LEVEL) ||
    (typeof import.meta !== "undefined" &&
      (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_LOG_LEVEL) ||
    "info";
  return raw in LEVEL_NUM ? (raw as LogLevel) : "info";
}

let minLevel = configuredLevel();
const queue: Entry[] = [];
let timer: ReturnType<typeof setInterval> | null = null;
let dropped = 0;

function ensureTimer() {
  if (timer !== null || typeof window === "undefined") return;
  timer = setInterval(() => void flush(), FLUSH_MS);
  // Ship what's left when the page goes away (best-effort, keepalive).
  window.addEventListener("pagehide", () => void flush(true));
}

export function setLogLevel(level: LogLevel) {
  minLevel = level;
}

function log(level: LogLevel, args: unknown[], source?: string) {
  const message = args
    .map((a) => {
      if (typeof a === "string") return a;
      try {
        return JSON.stringify(a);
      } catch {
        return String(a);
      }
    })
    .join(" ");

  // Console mirroring at the configured level.
  if (LEVEL_NUM[level] >= LEVEL_NUM[minLevel]) {
    const fn =
      level === "error"
        ? console.error
        : level === "warn"
          ? console.warn
          : level === "debug"
            ? console.debug
            : console.log;
    fn(source ? `[${source}] ${message}` : message);
  }

  // Queue everything at info+ for reporting; debug only when explicitly on.
  if (LEVEL_NUM[level] < LEVEL_NUM[minLevel]) return;
  ensureTimer();
  if (queue.length >= MAX_QUEUE) {
    dropped++;
    queue.shift();
  }
  queue.push({ level, message, source, ts: Date.now() });
  // Errors are urgent — flush them immediately.
  if (level === "error") void flush();
}

const caller = () => {
  try {
    const stack = new Error().stack?.split("\n")[3] ?? "";
    const m = stack.match(/([\w./-]+\.(?:tsx?|jsx?))(?::(\d+))?/);
    return m ? `${m[1]}${m[2] ? ":" + m[2] : ""}` : "app";
  } catch {
    return "app";
  }
};

export const logger = {
  debug: (...args: unknown[]) => log("debug", args, caller()),
  info: (...args: unknown[]) => log("info", args, caller()),
  warn: (...args: unknown[]) => log("warn", args, caller()),
  error: (...args: unknown[]) => log("error", args, caller()),
  /** Attach metadata to the next message by prefixing it into the string. */
  child: (name: string) => ({
    debug: (...a: unknown[]) => log("debug", a, name),
    info: (...a: unknown[]) => log("info", a, name),
    warn: (...a: unknown[]) => log("warn", a, name),
    error: (...a: unknown[]) => log("error", a, name),
  }),
};

async function flush(keepalive = false) {
  if (queue.length === 0) return;
  const batch = queue.splice(0, queue.length);
  if (dropped > 0) {
    batch.push({
      level: "warn",
      message: `${dropped} frontend log entries dropped (queue full)`,
      ts: Date.now(),
    });
    dropped = 0;
  }
  try {
    await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entries: batch }),
      keepalive,
    });
  } catch {
    // Reporting must never break the app. Put the batch back (bounded).
    for (let i = batch.length - 1; i >= 0 && queue.length < MAX_QUEUE; i--) queue.unshift(batch[i]);
  }
}
