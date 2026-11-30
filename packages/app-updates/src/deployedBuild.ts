import { isSemanticVersion } from './version';

/** Meta tag the running bundle reads for the deployed app version. */
export const APP_VERSION_META = 'app-version';

/** Meta tag the running bundle reads for the deployed build id. */
export const APP_BUILD_META = 'app-build';

/** Query marker that keeps the version check out of any HTTP or worker cache. */
export const VERSION_CHECK_PARAM = '__version_check';

/** Version and build identifiers of the deployed app. */
export interface DeployedBuild {
  version: string;
  build: string | null;
}

/** Extracts deployed version and build identifiers from HTML `<meta>` tags. */
export function parseDeployedBuild(html: string): DeployedBuild {
  const document = new DOMParser().parseFromString(html, 'text/html');
  const version = document
    .querySelector(`meta[name="${APP_VERSION_META}"]`)
    ?.getAttribute('content')
    ?.trim();
  if (!version || !isSemanticVersion(version)) {
    throw new Error('Latest app version is unavailable');
  }
  const build =
    document
      .querySelector(`meta[name="${APP_BUILD_META}"]`)
      ?.getAttribute('content')
      ?.trim() || null;
  return { version, build };
}

/** Version checks give up after this long so a stalled network cannot hang them. */
export const DEFAULT_VERSION_CHECK_TIMEOUT_MS = 10_000;

export interface FetchDeployedBuildOptions {
  /** Page whose deployed markup should be read; defaults to the current URL. */
  href?: string;
  /** Timestamp for the cache-busting query; injectable for deterministic tests. */
  now?: number;
  /** Fetch implementation; defaults to the global one. */
  fetchImpl?: typeof fetch;
  /** Abort the request after this many ms; defaults to 10 s. */
  timeoutMs?: number;
}

/**
 * Fetches the deployed document with a cache-busting marker and reads its build
 * meta tags. Rejects when the response is not readable or has no version.
 */
export async function fetchDeployedBuild({
  href,
  now = Date.now(),
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_VERSION_CHECK_TIMEOUT_MS,
}: FetchDeployedBuildOptions = {}): Promise<DeployedBuild> {
  const base = href ?? globalThis.location?.href;
  if (!base) throw new Error('Version check needs a page URL');
  const url = new URL(base);
  url.hash = '';
  url.searchParams.set(VERSION_CHECK_PARAM, String(now));

  // A background launch check must not sit on "Checking…" for minutes when the
  // network is stalled (a common cold-start state on mobile). Abort it and let
  // the caller report a failed check; the next poll tries again.
  const controller =
    typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller
    ? setTimeout(() => controller.abort(), Math.max(0, timeoutMs))
    : null;
  try {
    const response = await fetchImpl(url, {
      cache: 'no-store',
      ...(controller ? { signal: controller.signal } : {}),
    });
    if (!response.ok) throw new Error('Version check failed');
    return parseDeployedBuild(await response.text());
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}
