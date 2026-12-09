import { createConsolePlugin, createLogger } from "@ilovecode33/logger";
import {
  attachGlobalErrorHandlers,
  attachPageViewTracker,
  createPostHogTransport,
  createReactErrorHandlers,
  createTelemetryPlugin,
  resolveTelemetryEnvironment,
} from "@ilovecode33/telemetry";

export const appEnv = resolveTelemetryEnvironment({
  env: import.meta.env.PUBLIC_APP_ENV,
  isDev: Boolean(import.meta.env.DEV),
  prNumber: import.meta.env.PUBLIC_PR_NUMBER,
});

export const appLogger = createLogger({
  namespace: "okr-web",
  level: import.meta.env.DEV ? "debug" : "info",
  plugins: [
    ...(import.meta.env.DEV ? [createConsolePlugin()] : []),
    createTelemetryPlugin({
      app: "okr-web",
      env: appEnv,
      release: import.meta.env.PUBLIC_APP_VERSION,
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

/** Attaches global error handlers and SPA PV/UV tracking once at app startup. */
export function initTelemetry(): void {
  if (initialized) return;
  initialized = true;
  attachGlobalErrorHandlers(appLogger);
  attachPageViewTracker(appLogger);
}
