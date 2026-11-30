import { afterEach, describe, expect, rs, test } from '@rstest/core';
import {
  APP_BUILD_META,
  APP_VERSION_META,
  VERSION_CHECK_PARAM,
  fetchDeployedBuild,
  parseDeployedBuild,
} from './deployedBuild';

const BUILD = '2026-11-28T16:03:00.000Z';

afterEach(() => {
  rs.unstubAllGlobals();
});

function page(version: string, build?: string): string {
  return `<html><head><meta name="${APP_VERSION_META}" content="${version}">${
    build ? `<meta name="${APP_BUILD_META}" content="${build}">` : ''
  }</head></html>`;
}

describe('parseDeployedBuild', () => {
  test('reads the version and build meta tags', () => {
    expect(parseDeployedBuild(page('0.8.3', BUILD))).toEqual({
      version: '0.8.3',
      build: BUILD,
    });
  });

  test('treats a missing build tag as unknown', () => {
    expect(parseDeployedBuild(page('0.8.3')).build).toBeNull();
  });

  test('trims whitespace around tag content', () => {
    expect(
      parseDeployedBuild(
        `<meta name="${APP_VERSION_META}" content=" 0.8.3 "><meta name="${APP_BUILD_META}" content=" ${BUILD} ">`,
      ),
    ).toEqual({ version: '0.8.3', build: BUILD });
  });

  test('rejects a page without a valid version', () => {
    expect(() => parseDeployedBuild('<html></html>')).toThrow();
    expect(() => parseDeployedBuild(page('latest'))).toThrow();
  });
});

describe('fetchDeployedBuild', () => {
  test('requests the page with a cache-busting marker and no hash', async () => {
    const fetchMock = rs.fn(
      async () => new Response(page('0.8.3', BUILD), { status: 200 }),
    );

    const deployed = await fetchDeployedBuild({
      href: 'https://app.test/okrs?filter=q4#sync=room',
      now: 1234,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(deployed).toEqual({ version: '0.8.3', build: BUILD });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      URL,
      RequestInit,
    ];
    expect(String(url)).toBe(
      `https://app.test/okrs?filter=q4&${VERSION_CHECK_PARAM}=1234`,
    );
    expect(init.cache).toBe('no-store');
  });

  test('rejects a failed response so the caller can report a failed check', async () => {
    const fetchImpl = rs.fn(
      async () => new Response('nope', { status: 503 }),
    ) as unknown as typeof fetch;

    await expect(
      fetchDeployedBuild({ href: 'https://app.test/', fetchImpl }),
    ).rejects.toThrow();
  });

  test('needs a page URL to check against', async () => {
    await expect(fetchDeployedBuild({ href: '' })).rejects.toThrow();
  });
});

describe('fetchDeployedBuild timeout', () => {
  test('aborts a stalled request so the check can fail', async () => {
    const fetchMock = rs.fn(
      (_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(new Error('aborted')),
          );
        }),
    );

    const pending = fetchDeployedBuild({
      href: 'https://app.test/',
      fetchImpl: fetchMock as unknown as typeof fetch,
      timeoutMs: 20,
    });

    await expect(pending).rejects.toThrow();
    const init = fetchMock.mock.calls[0]?.[1];
    expect(init?.signal?.aborted).toBe(true);
  });
});

describe('fetchDeployedBuild without AbortController', () => {
  test('still resolves when the environment cannot abort', async () => {
    rs.stubGlobal('AbortController', undefined);
    const fetchMock = rs.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) =>
        new Response(page('0.8.3', BUILD), { status: 200 }),
    );

    await expect(
      fetchDeployedBuild({
        href: 'https://app.test/',
        fetchImpl: fetchMock as unknown as typeof fetch,
      }),
    ).resolves.toEqual({ version: '0.8.3', build: BUILD });
    const init = fetchMock.mock.calls[0]?.[1];
    expect(init?.signal).toBeUndefined();
  });
});
