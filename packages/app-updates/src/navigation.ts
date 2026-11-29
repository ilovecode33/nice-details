/** Query marker the service worker answers with network markup for an update. */
export const UPDATE_MARKER = '__refresh';

/**
 * URL for the one-shot update navigation: the root document with a `__refresh`
 * marker. Other query parameters are dropped; the hash stays so a room link or
 * route anchor survives the update.
 */
export function updateNavigationUrl(
  href: string,
  now: number = Date.now(),
): string {
  const url = new URL(href);
  url.pathname = '/';
  url.search = '';
  url.searchParams.set(UPDATE_MARKER, String(now));
  return url.toString();
}

/**
 * Removes the update marker from the address bar after the update navigation
 * boots, keeping other query parameters and the hash, and without adding a
 * history entry.
 */
export function clearUpdateMarker(target: Window = globalThis.window): void {
  if (!target) return;
  const url = new URL(target.location.href);
  if (!url.searchParams.has(UPDATE_MARKER)) return;
  url.searchParams.delete(UPDATE_MARKER);
  target.history.replaceState(
    null,
    '',
    `${url.pathname}${url.search}${url.hash}`,
  );
}
