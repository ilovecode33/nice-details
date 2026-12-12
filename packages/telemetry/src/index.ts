export { createTelemetryPlugin } from "./createTelemetryPlugin";
export { createAnonymousDistinctId, getOrCreateAnonymousDistinctId } from "./distinctId";
export type { DistinctIdStorage } from "./distinctId";
export {
  isLocalEnvironment,
  isLocalHostname,
  normalizeTelemetryEnvironment,
  resolveTelemetryEnvironment,
} from "./environment";
export type { ResolveTelemetryEnvironmentOptions } from "./environment";
export { attachGlobalErrorHandlers } from "./globalErrors";
export type { GlobalErrorTarget } from "./globalErrors";
export { attachPageViewTracker } from "./pageTracker";
export type { PageViewTrackerOptions, PageViewTrackerTarget } from "./pageTracker";
export { createPostHogTransport } from "./posthogTransport";
export { createServerLogger } from "./serverLogger";
export type { ServerLoggerOptions } from "./serverLogger";
export { createReactErrorHandlers } from "./reactErrors";
export type { ReactRootErrorHandlers, ReactRootErrorInfo } from "./reactErrors";
export { sanitizeContext } from "./sanitize";
export type {
  PostHogTransportOptions,
  TelemetryEnvironment,
  TelemetryEvent,
  TelemetryPluginOptions,
  TelemetryTransport,
} from "./types";
