import { describe, expect, rs, test } from '@rstest/core';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useAppUpdate } from './useAppUpdate';

const BUILD = '2026-11-28T16:03:00.000Z';

function page(version: string, build?: string): string {
  return `<html><head><meta name="app-version" content="${version}">${
    build ? `<meta name="app-build" content="${build}">` : ''
  }</head></html>`;
}

function fetchReturning(html: string) {
  return rs.fn(
    async () => new Response(html, { status: 200 }),
  ) as unknown as typeof fetch;
}

const enabled = { enabled: true as const };

describe('useAppUpdate', () => {
  test('is not ready when the deployed version and build match this one', async () => {
    const { result } = renderHook(() =>
      useAppUpdate('0.8.2', BUILD, {
        ...enabled,
        fetchImpl: fetchReturning(page('0.8.2', BUILD)),
      }),
    );
    await waitFor(() => expect(result.current.latestVersion).toBe('0.8.2'));
    expect(result.current.updateReady).toBe(false);
    expect(result.current.checkFailed).toBe(false);
  });

  test('is ready when the same version was rebuilt', async () => {
    const { result } = renderHook(() =>
      useAppUpdate('0.8.2', BUILD, {
        ...enabled,
        fetchImpl: fetchReturning(page('0.8.2', '2026-11-28T16:10:00.000Z')),
      }),
    );
    await waitFor(() => expect(result.current.updateReady).toBe(true));
    expect(result.current.latestVersion).toBe('0.8.2');
  });

  test('is ready when the deployed version is newer', async () => {
    const { result } = renderHook(() =>
      useAppUpdate('0.8.2', BUILD, {
        ...enabled,
        fetchImpl: fetchReturning(page('0.9.0', BUILD)),
      }),
    );
    await waitFor(() => expect(result.current.updateReady).toBe(true));
    expect(result.current.latestVersion).toBe('0.9.0');
  });

  test('reports a failed check without claiming an update', async () => {
    const fetchImpl = rs.fn(
      async () => new Response('offline', { status: 503 }),
    ) as unknown as typeof fetch;
    const { result } = renderHook(() =>
      useAppUpdate('0.8.2', BUILD, { ...enabled, fetchImpl }),
    );

    await waitFor(() => expect(result.current.checkFailed).toBe(true));
    expect(result.current.updateReady).toBe(false);
  });

  test('does nothing while disabled', async () => {
    const fetchImpl = fetchReturning(page('0.9.0', BUILD));
    const { result } = renderHook(() =>
      useAppUpdate('0.8.2', BUILD, { enabled: false, fetchImpl }),
    );

    await act(async () => {});
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(result.current.updateReady).toBe(false);
  });

  test('navigates to the __refresh marker on update()', () => {
    const replaceMock = rs.fn();
    const originalLocation = window.location;

    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        ...originalLocation,
        href: 'https://okr.test/okrs?filter=q4#sync=room',
        replace: replaceMock,
      },
    });

    try {
      const { result } = renderHook(() =>
        useAppUpdate('0.8.1', BUILD, { enabled: false }),
      );

      act(() => {
        result.current.update();
      });

      expect(replaceMock).toHaveBeenCalledTimes(1);
      const target = new URL(String(replaceMock.mock.calls[0][0]));
      expect(target.origin).toBe('https://okr.test');
      expect(target.pathname).toBe('/');
      expect(target.searchParams.has('__refresh')).toBe(true);
      // Page-specific query parameters are dropped, the room link survives.
      expect(target.searchParams.has('filter')).toBe(false);
      expect(target.hash).toBe('#sync=room');
    } finally {
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: originalLocation,
      });
    }
  });
});
