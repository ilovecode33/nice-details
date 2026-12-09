import type { Logger } from "@ilovecode33/logger";

export interface ReactRootErrorInfo {
  componentStack?: string;
}

export interface ReactRootErrorHandlers {
  onUncaughtError: (error: unknown, errorInfo: ReactRootErrorInfo) => void;
  onCaughtError: (error: unknown, errorInfo: ReactRootErrorInfo) => void;
}

/**
 * Creates React 19 `createRoot` error callbacks (`onUncaughtError` and
 * `onCaughtError`) that forward React render/lifecycle failures with their
 * component stack to `logger.error(...)`.
 */
export function createReactErrorHandlers(logger: Logger): ReactRootErrorHandlers {
  return {
    onUncaughtError(error, errorInfo) {
      logger.error("React uncaught error", error, {
        source: "react.uncaught",
        ...(errorInfo.componentStack ? { componentStack: errorInfo.componentStack } : {}),
      });
    },
    onCaughtError(error, errorInfo) {
      logger.error("React caught error", error, {
        source: "react.caught",
        ...(errorInfo.componentStack ? { componentStack: errorInfo.componentStack } : {}),
      });
    },
  };
}
