export {
  APP_BUILD_META,
  APP_VERSION_META,
  VERSION_CHECK_PARAM,
  fetchDeployedBuild,
  parseDeployedBuild,
} from "./deployedBuild";
export type { DeployedBuild, FetchDeployedBuildOptions } from "./deployedBuild";
export { UPDATE_MARKER, clearUpdateMarker, updateNavigationUrl } from "./navigation";
export {
  SERVICE_WORKER_URL,
  registerServiceWorker,
  requestServiceWorkerUpdate,
  watchServiceWorkerUpdates,
} from "./serviceWorker";
export type { RegisterServiceWorkerOptions } from "./serviceWorker";
export { isNewerVersion, isSemanticVersion } from "./version";
export { DEFAULT_CHECK_INTERVAL_MS, useAppUpdate } from "./useAppUpdate";
export type { AppUpdateOptions, AppUpdateState } from "./useAppUpdate";
export { isIOSSafari, isStandalone } from "./pwa";
export { useInstallPrompt } from "./useInstallPrompt";
export type { InstallPromptState } from "./useInstallPrompt";
export { runWhenIdle } from "./idle";
export {
  lazyWithPreload,
  scheduleIdlePreload,
  shouldDeferIdlePreload,
  useIdlePreload,
  useViewportReveal,
} from "./lazy";
export type {
  IdlePreloadHandle,
  IdlePreloadOptions,
  Preloadable,
  PreloadableLazyComponent,
  PreloadTarget,
  ViewportRevealOptions,
} from "./lazy";
export { formatBuildTime } from "./buildInfo";
