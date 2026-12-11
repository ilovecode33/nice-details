/**
 * Deployment auto-refresh.
 *
 * The server emits /version.json on every frontend build. This module polls
 * it and dispatches a `gallery:deploy-update` event when the id changes.
 * Each page decides how to react:
 *   - display (/show): soft refresh (re-fetch data + re-layout, keep fullscreen)
 *   - other pages: full reload (picks up new JS/CSS)
 *
 * Safety rules:
 *  - never refresh while an upload / transcode is in progress (busy gate)
 *  - never refresh a hidden tab; wait until it becomes visible again
 *  - ignore 404 (dev server has no version.json) and transient network errors
 */

import { appLogger } from "../telemetry";

const VERSION_URL = "/version.json";
const POLL_MS = 15_000;
export const DEPLOY_UPDATE_EVENT = "gallery:deploy-update";

let currentId: string | null = null;
let pending = false;
let busy = false;
let started = false;

/** Called by GalleryProvider so a deployment never interrupts an upload. */
export function setAutoRefreshBusy(value: boolean): void {
  busy = value;
  if (!busy) maybeNotify();
}

function maybeNotify(): void {
  if (!pending || busy) return;
  if (typeof document !== "undefined" && document.visibilityState !== "visible") {
    return; // retry when the tab becomes visible again
  }
  pending = false;
  window.dispatchEvent(new CustomEvent(DEPLOY_UPDATE_EVENT));
}

async function poll(): Promise<void> {
  try {
    const response = await fetch(VERSION_URL, { cache: "no-store" });
    if (!response.ok) return; // 404 in dev — HMR already handles updates
    const data = (await response.json()) as { id?: string };
    if (!data.id) return;

    if (currentId === null) {
      currentId = data.id; // baseline on first successful poll
      return;
    }
    if (data.id !== currentId) {
      appLogger.info(`New deployment detected (${data.id.slice(0, 8)})`);
      currentId = data.id;
      pending = true;
      maybeNotify();
    }
  } catch {
    // offline / backend restarting — try again next tick
  }
}

export function startAutoRefresh(): () => void {
  if (started) return () => {};
  started = true;
  void poll();
  const timer = window.setInterval(() => void poll(), POLL_MS);
  const onVisible = () => maybeNotify();
  document.addEventListener("visibilitychange", onVisible);

  return () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisible);
    started = false;
  };
}
