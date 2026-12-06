import { afterEach, describe, expect, test } from "vitest";
import { act, fireEvent, renderHook, screen, waitFor } from "@testing-library/react";
import { UIFoundation, useLocale } from "@ilovecode33/ui";
import type { ReactNode } from "react";
import { DICTIONARIES } from "./i18n";
import { clearQueryCache } from "@ilovecode33/query";
import { prefetchDocumentQueries, useDocument } from "./useDocument";

afterEach(() => {
  clearQueryCache();
});

function wrapper({ children }: { children: ReactNode }) {
  return <UIFoundation dictionaries={DICTIONARIES}>{children}</UIFoundation>;
}

describe("useDocument", () => {
  test("loads the requested document after the lazy chunk resolves", async () => {
    const { result } = renderHook(() => useDocument("privacy"), { wrapper });

    expect(result.current.text).toBeNull();
    expect(result.current.failed).toBe(false);

    await waitFor(() => expect(result.current.text).toContain("Information we store"));
  });

  test("loads a different document for another kind", async () => {
    const { result } = renderHook(() => useDocument("help"), { wrapper });

    await waitFor(() => expect(result.current.text).toContain("What an OKR is"));
  });

  test("loads the new language when the locale changes", async () => {
    function LocaleSwitch({ children }: { children: ReactNode }) {
      const { setLocale } = useLocale();
      return (
        <>
          {children}
          <button type="button" onClick={() => setLocale("de")}>
            switch to German
          </button>
        </>
      );
    }

    const { result } = renderHook(() => useDocument("help"), {
      wrapper: ({ children }) => (
        <UIFoundation dictionaries={DICTIONARIES}>
          <LocaleSwitch>{children}</LocaleSwitch>
        </UIFoundation>
      ),
    });
    await waitFor(() => expect(result.current.text).toContain("What an OKR is"));

    fireEvent.click(screen.getByRole("button", { name: "switch to German" }));

    await waitFor(() => expect(result.current.text).toContain("Was ein OKR ist"));
  });

  test("reports a failure and retries on demand", async () => {
    const { result } = renderHook(() => useDocument("missing" as "privacy"), { wrapper });

    await waitFor(() => expect(result.current.failed).toBe(true));
    expect(result.current.text).toBeNull();

    act(() => result.current.reload());
    await waitFor(() => expect(result.current.failed).toBe(true));
  });

  test("renders prefetched documents synchronously without a loading flash", async () => {
    await prefetchDocumentQueries("en");
    const { result } = renderHook(() => useDocument("help"), { wrapper });
    expect(result.current.text).toContain("What an OKR is");
    expect(result.current.failed).toBe(false);
  });
});
