import { createConsolePlugin, createLogger, type Logger } from "@ilovecode33/logger";
import { createTelemetryPlugin } from "./createTelemetryPlugin";
import { resolveTelemetryEnvironment } from "./environment";
import { createPostHogTransport } from "./posthogTransport";
import type { TelemetryTransport } from "./types";

export interface ServerLoggerOptions {
  /** Service namespace attached to every record (e.g. `"cat-gallery"`). */
  namespace: string;
  /** PostHog project key from the Worker secret `POSTHOG_KEY`; absent disables forwarding. */
  apiKey?: string;
  /** PostHog host override (`POSTHOG_HOST` secret); defaults to the transport default. */
  host?: string;
  /** Deployment environment override (`APP_ENV` var: production/preview/...). */
  environment?: string;
  /** Request hostname used for environment resolution when `environment` is unset. */
  hostname?: string;
  /** Stable distinct ID for server events; defaults to `<namespace>-worker`. */
  distinctId?: string;
  /** Worker `ctx.waitUntil`, keeping flush subrequests alive past the response. */
  waitUntil?: (promise: Promise<unknown>) => void;
  /** Transport override (tests); defaults to the PostHog HTTP transport. */
  transport?: TelemetryTransport;
}

/**
 * Logger for Cloudflare Workers: structured console output (Workers Logs)
 * plus error forwarding to PostHog through the telemetry plugin, so server
 * failures aggregate with browser telemetry in one project.
 *
 * Server adaptations over the browser plugin defaults: events flush
 * immediately (isolates are frozen between requests, so interval batching
 * would lose them), every flush is registered with `waitUntil` when
 * provided, and the distinct ID is the stable service identity instead of
 * a per-visitor anonymous ID. Without an API key the PostHog transport
 * no-ops and only console logging remains.
 */
export function createServerLogger(options: ServerLoggerOptions): Logger {
  const inner =
    options.transport ??
    createPostHogTransport({
      apiKey: options.apiKey,
      host: options.host,
    });
  const transport: TelemetryTransport = {
    name: inner.name,
    send(events, sendOptions) {
      const promise = Promise.resolve(inner.send(events, sendOptions));
      options.waitUntil?.(promise);
      return promise;
    },
  };
  return createLogger({
    namespace: options.namespace,
    plugins: [
      createConsolePlugin(),
      createTelemetryPlugin({
        app: options.namespace,
        env: resolveTelemetryEnvironment({
          env: options.environment,
          hostname: options.hostname,
        }),
        transport,
        distinctId: options.distinctId ?? `${options.namespace}-worker`,
        batchSize: 1,
        flushIntervalMs: 0,
        flushOnUnload: false,
      }),
    ],
  });
}
