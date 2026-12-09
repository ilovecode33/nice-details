# @ilovecode33/telemetry

Zero-dependency telemetry plugin for [`@ilovecode33/logger`](../logger/README.md). Turns structured
errors and domain events into batched, redacted telemetry payloads for PostHog (or any custom
`TelemetryTransport`) across browsers, Cloudflare Workers, and Node/Bun.

## Usage

```ts
import { createConsolePlugin, createLogger } from "@ilovecode33/logger";
import {
  attachGlobalErrorHandlers,
  createPostHogTransport,
  createTelemetryPlugin,
  resolveTelemetryEnvironment,
} from "@ilovecode33/telemetry";

const env = resolveTelemetryEnvironment({
  env: import.meta.env.PUBLIC_APP_ENV,
  isDev: import.meta.env.DEV,
  prNumber: import.meta.env.PUBLIC_PR_NUMBER,
});

const logger = createLogger({
  namespace: "okr-web",
  plugins: [
    createConsolePlugin(),
    createTelemetryPlugin({
      app: "okr-web",
      env,
      release: import.meta.env.PUBLIC_APP_VERSION,
      transport: createPostHogTransport({
        apiKey: import.meta.env.PUBLIC_POSTHOG_KEY,
        host: import.meta.env.PUBLIC_POSTHOG_HOST,
      }),
    }),
  ],
});

const detach = attachGlobalErrorHandlers(logger);
logger.event("app_loaded");
logger.error("Sync failed", new Error("WebSocket closed"), { roomId: "r1" });
```

## Environments

`resolveTelemetryEnvironment()` normalizes environments into `"local"`, `"staging"`, or
`"production"`:

- **`"local"`** (`DEV`, `localhost`, or `PUBLIC_APP_ENV=local`): telemetry is **disabled by
  default** (zero timers, zero unload listeners, zero network requests).
- **`"staging"`** (PR previews or `PUBLIC_APP_ENV=staging` / `preview`): events are tagged with
  `env: "staging"`.
- **`"production"`** (`PUBLIC_APP_ENV=production` or deployed non-local host): events are tagged
  with `env: "production"`.

## Privacy & Safety

- Sensitive context keys (`password`, `token`, `secret`, `authorization`, `cookie`, `apiKey`,
  `roomKey`) are automatically redacted before leaving the device.
- When `apiKey` is omitted or `enabled: false`, `createPostHogTransport` performs zero network
  requests.
- Uses an anonymous cookie-free per-session `distinctId` by default.
