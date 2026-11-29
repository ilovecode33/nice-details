import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchDeployedBuild } from './deployedBuild';
import { updateNavigationUrl } from './navigation';
import {
  requestServiceWorkerUpdate,
  watchServiceWorkerUpdates,
} from './serviceWorker';
import { isNewerVersion } from './version';

/** How often an open app re-checks the deployed version. */
export const DEFAULT_CHECK_INTERVAL_MS = 15 * 60 * 1000;

export interface AppUpdateState {
  /** A newer app version or build is available to load. */
  updateReady: boolean;
  checking: boolean;
  latestVersion: string | null;
  checkFailed: boolean;
  /** Loads a fresh copy of the app after the user chooses to apply the update. */
  update: () => void;
}

export interface AppUpdateOptions {
  /** Set false to disable polling and worker listeners (development builds). */
  enabled?: boolean;
  /** Re-check interval while the app stays open. */
  checkIntervalMs?: number;
  /** Fetch implementation for the version check; defaults to the global one. */
  fetchImpl?: typeof fetch;
}

/**
 * Checks the deployed version on launch, when the app becomes visible, and
 * periodically while open. It never reloads unless the user chooses Update now.
 *
 * The running bundle must expose its own version and build id (see the
 * `app-version` and `app-build` meta tags in the package README), and the app
 * must serve the matching `sw.js` from this package.
 */
export function useAppUpdate(
  currentVersion: string,
  currentBuild?: string,
  {
    enabled = true,
    checkIntervalMs = DEFAULT_CHECK_INTERVAL_MS,
    fetchImpl,
  }: AppUpdateOptions = {},
): AppUpdateState {
  const [workerUpdateReady, setWorkerUpdateReady] = useState(false);
  const [checking, setChecking] = useState(false);
  const [latestVersion, setLatestVersion] = useState<string | null>(null);
  const [latestBuild, setLatestBuild] = useState<string | null>(null);
  const [checkFailed, setCheckFailed] = useState(false);
  const checkingRef = useRef(false);

  const checkForUpdates = useCallback(async () => {
    if (checkingRef.current) return;
    checkingRef.current = true;
    setChecking(true);
    setCheckFailed(false);
    try {
      requestServiceWorkerUpdate();
      const deployed = await fetchDeployedBuild({ fetchImpl });
      setLatestVersion(deployed.version);
      setLatestBuild(deployed.build);
    } catch {
      setCheckFailed(true);
    } finally {
      checkingRef.current = false;
      setChecking(false);
    }
  }, [fetchImpl]);

  useEffect(() => {
    if (!enabled) return;
    const stopWatching = watchServiceWorkerUpdates(() =>
      setWorkerUpdateReady(true),
    );

    const checkWhenVisible = () => {
      if (document.visibilityState === 'visible') {
        void checkForUpdates();
      }
    };
    checkWhenVisible();
    document.addEventListener('visibilitychange', checkWhenVisible);
    const interval = window.setInterval(checkWhenVisible, checkIntervalMs);

    return () => {
      stopWatching();
      document.removeEventListener('visibilitychange', checkWhenVisible);
      window.clearInterval(interval);
    };
  }, [checkForUpdates, checkIntervalMs, enabled]);

  const update = useCallback(() => {
    // Navigate to the marker instead of reloading: the service worker answers
    // this navigation with network markup, so the first click already shows the
    // new version even while it rewrites the cached shell. `clearUpdateMarker`
    // strips the marker again once the new build boots.
    globalThis.location.replace(updateNavigationUrl(globalThis.location.href));
  }, []);

  const hasNewerVersion =
    latestVersion !== null && isNewerVersion(latestVersion, currentVersion);
  const sameBuildId =
    Boolean(currentBuild && latestBuild) && latestBuild === currentBuild;
  const sameDeployedBuild = latestVersion === currentVersion && sameBuildId;
  const hasNewerBuild =
    latestVersion === currentVersion &&
    Boolean(currentBuild && latestBuild && !sameBuildId);

  return {
    updateReady:
      hasNewerVersion ||
      hasNewerBuild ||
      (workerUpdateReady && !sameDeployedBuild),
    checking,
    latestVersion,
    checkFailed,
    update,
  };
}
