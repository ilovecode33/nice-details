# @ilovecode33/logger

Zero-dependency structured logger with a plugin architecture (`LoggerPlugin`) for browsers,
Cloudflare Workers, and Node/Bun runtimes.

## Usage

```ts
import { createConsolePlugin, createLogger } from "@ilovecode33/logger";

const logger = createLogger({
  namespace: "okr-web",
  level: "info",
  plugins: [createConsolePlugin()],
});

logger.info("Workspace hydrated", { objectives: 4 });
logger.event("okr_created", { quarter: "2026-Q4" });
logger.error("Failed to sync room", new Error("WebSocket closed"), { roomId: "r1" });

const syncLogger = logger.child("sync", { transport: "ws" });
syncLogger.warn("Reconnecting");
```

## Plugins

Pass any `LoggerPlugin` via `plugins` or register dynamically with `logger.use(plugin)`.
`@ilovecode33/telemetry` ships as a first-class plugin (`createTelemetryPlugin`) that forwards
errors and structured events to PostHog or custom transports.
