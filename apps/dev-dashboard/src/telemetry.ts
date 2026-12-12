import { createConsolePlugin, createLogger } from "@ilovecode33/logger";
import {
  attachGlobalErrorHandlers,
  attachPageViewTracker,
  createPostHogTransport,
  createReactErrorHandlers,
  createTelemetryPlugin,
  resolveTelemetryEnvironment,
} from "@ilovecode33/telemetry";

/**
 * Dev Dashboard frontend logger + telemetry, using the repo-standard
 * @ilovecode33/logger/@ilovecode33/telemetry stack (same wiring as
 * cat-gallery/ui-landing/okr-web): console output in development, errors
 * and page views forwarded to PostHog in deployed environments when
 * PUBLIC_POSTHOG_KEY/HOST vars are configured at build time.
 */
export const appEnv = resolveTelemetryEnvironment({
  env: import.meta.env.PUBLIC_APP_ENV,
  isDev: Boolean(import.meta.env.DEV),
  prNumber: import.meta.env.PUBLIC_PR_NUMBER,
});

export const appLogger = createLogger({
  namespace: "dev-dashboard",
  level: import.meta.env.DEV ? "debug" : "info",
  plugins: [
    ...(import.meta.env.DEV ? [createConsolePlugin()] : []),
    createTelemetryPlugin({
      app: "dev-dashboard",
      env: appEnv,
      transport: createPostHogTransport({
        apiKey: import.meta.env.PUBLIC_POSTHOG_KEY,
        host: import.meta.env.PUBLIC_POSTHOG_HOST,
      }),
    }),
  ],
});

/** React 19 `createRoot` callbacks that forward render errors to `appLogger`. */
export const rootErrorHandlers = createReactErrorHandlers(appLogger);

let initialized = false;

/** Attaches global error handlers and SPA page-view tracking once at startup. */
export function initTelemetry(): void {
  if (initialized) return;
  initialized = true;
  attachGlobalErrorHandlers(appLogger);
  attachPageViewTracker(appLogger);
}
