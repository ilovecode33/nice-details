import { describe, expect, test } from "vitest";
import { createLogger, type LogRecord } from "@ilovecode33/logger";
import { attachPageViewTracker, type PageViewTrackerTarget } from "./pageTracker";

describe("attachPageViewTracker", () => {
  test("captures initial load and deduplicated SPA navigations, then cleans up", () => {
    const records: LogRecord[] = [];
    const logger = createLogger({
      plugins: [{ name: "mem", onLog: (r) => records.push(r) }],
    });

    const listeners = new Map<string, Set<() => void>>();
    const location = {
      href: "https://okr.ilovecode33.fyi/",
      pathname: "/",
      host: "okr.ilovecode33.fyi",
    };

    const history = {
      pushState(_data: unknown, _unused: string, url?: string | URL | null) {
        if (typeof url === "string") {
          location.pathname = url;
          location.href = `https://okr.ilovecode33.fyi${url}`;
        }
      },
      replaceState(_data: unknown, _unused: string, url?: string | URL | null) {
        if (typeof url === "string") {
          location.pathname = url;
          location.href = `https://okr.ilovecode33.fyi${url}`;
        }
      },
    };

    const target: PageViewTrackerTarget = {
      location,
      document: { title: "My OKRs", referrer: "https://ilovecode33.fyi/" },
      history,
      addEventListener(type, fn) {
        let set = listeners.get(type);
        if (!set) {
          set = new Set();
          listeners.set(type, set);
        }
        set.add(fn);
      },
      removeEventListener(type, fn) {
        listeners.get(type)?.delete(fn);
      },
    };

    const detach = attachPageViewTracker(logger, { target });

    // Initial PV captured
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      event: "$pageview",
      context: {
        $current_url: "https://okr.ilovecode33.fyi/",
        $pathname: "/",
        $host: "okr.ilovecode33.fyi",
        $title: "My OKRs",
        $referrer: "https://ilovecode33.fyi/",
      },
    });

    // Duplicate replaceState to same URL is deduplicated
    history.replaceState(null, "", "/");
    expect(records).toHaveLength(1);

    // SPA navigation via pushState increments PV
    history.pushState(null, "", "/settings");
    expect(records).toHaveLength(2);
    expect(records[1]?.context.$pathname).toBe("/settings");

    // Back navigation via popstate increments PV
    location.pathname = "/";
    location.href = "https://okr.ilovecode33.fyi/";
    for (const fn of listeners.get("popstate") ?? []) fn();
    expect(records).toHaveLength(3);

    // Cleanup restores history and removes listeners
    detach();
    history.pushState(null, "", "/journal");
    expect(records).toHaveLength(3);
    expect(listeners.get("popstate")?.size).toBe(0);
    expect(listeners.get("hashchange")?.size).toBe(0);
  });

  test("returns no-op cleanup when target is null", () => {
    const logger = createLogger();
    const detach = attachPageViewTracker(logger, { target: null });
    expect(() => detach()).not.toThrow();
  });
});
