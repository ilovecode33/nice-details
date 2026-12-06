import { afterEach, describe, expect, test, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { clearQueryCache, invalidateQuery, prefetchQuery, setQueryData, useQuery } from "./index";

afterEach(() => {
  clearQueryCache();
});

describe("useQuery (SWR)", () => {
  test("renders prefetched data synchronously without showing isLoading, then revalidates in background", async () => {
    await prefetchQuery(["items"], async () => "v1");

    const fetcher = vi.fn(async () => "v2");
    const { result } = renderHook(() => useQuery(["items"], fetcher, { staleTime: 0 }));

    // Immediate stale data with no loading flash.
    expect(result.current.data).toBe("v1");
    expect(result.current.isLoading).toBe(false);

    // Background revalidation updates to fresh data.
    await waitFor(() => expect(result.current.data).toBe("v2"));
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  test("deduplicates concurrent in-flight fetches for the same key", async () => {
    let resolve!: (value: string) => void;
    const fetcher = vi.fn(
      () =>
        new Promise<string>((r) => {
          resolve = r;
        }),
    );

    const first = renderHook(() => useQuery(["dedupe"], fetcher));
    const second = renderHook(() => useQuery(["dedupe"], fetcher));

    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(first.result.current.isLoading).toBe(true);

    act(() => resolve("shared"));
    await waitFor(() => expect(first.result.current.data).toBe("shared"));
    expect(second.result.current.data).toBe("shared");
  });

  test("revalidates on window focus and reflects setQueryData immediately", async () => {
    let count = 0;
    const fetcher = vi.fn(async () => `rev-${++count}`);
    const { result } = renderHook(() => useQuery(["focus-key"], fetcher));

    await waitFor(() => expect(result.current.data).toBe("rev-1"));

    act(() => {
      window.dispatchEvent(new Event("focus"));
    });
    await waitFor(() => expect(result.current.data).toBe("rev-2"));

    act(() => {
      setQueryData(["focus-key"], "local-write");
    });
    expect(result.current.data).toBe("local-write");

    act(() => {
      invalidateQuery(["focus-key"]);
      window.dispatchEvent(new Event("focus"));
    });
    await waitFor(() => expect(result.current.data).toBe("rev-3"));
  });

  test("surfaces fetch errors and recovers on refetch", async () => {
    let shouldFail = true;
    const fetcher = vi.fn(async () => {
      if (shouldFail) throw new Error("boom");
      return "recovered";
    });

    const { result } = renderHook(() => useQuery(["err-key"], fetcher));
    await waitFor(() => expect(result.current.error).toBeInstanceOf(Error));
    expect(result.current.isLoading).toBe(false);

    shouldFail = false;
    act(() => result.current.refetch());
    await waitFor(() => expect(result.current.data).toBe("recovered"));
    expect(result.current.error).toBeNull();
  });
});
