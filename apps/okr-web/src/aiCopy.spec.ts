import { afterEach, describe, expect, test, vi } from "vitest";
import type { Objective } from "@ilovecode33/okr-shared";
import { copyActiveOkrsForAi } from "./aiCopy";
import { DICTIONARIES, interpolate } from "./i18n";

const t = (key: string) => interpolate(DICTIONARIES.en[key] ?? key);

const ACTIVE_OBJECTIVE: Objective = {
  id: "obj-1",
  title: "Ship mobile experience",
  note: "Focus on core flows",
  period: "2026 Q4",
  startDate: "2026-10-01",
  endDate: "2026-12-31",
  keyResults: [
    {
      id: "kr-1",
      title: "Screens verified",
      start: 0,
      target: 10,
      current: 6,
      weight: 5,
    },
  ],
  createdAt: "2026-10-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
};

const originalClipboard = navigator.clipboard;

afterEach(() => {
  Object.defineProperty(navigator, "clipboard", {
    value: originalClipboard,
    configurable: true,
  });
});

describe("copyActiveOkrsForAi", () => {
  test("writes formatted active OKRs to the clipboard and returns copied", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    const result = await copyActiveOkrsForAi([ACTIVE_OBJECTIVE], {
      now: "2026-12-04",
      ownerName: "Alex",
      locale: "en-US",
      t,
    });

    expect(result).toBe("copied");
    expect(writeText).toHaveBeenCalledOnce();
    const payload = writeText.mock.calls[0]?.[0] as string;
    expect(payload).toContain("# Active OKRs");
    expect(payload).toContain("## 1. Ship mobile experience");
    expect(payload).toContain("- ID: `obj-1`");
    expect(payload).toContain("[ID: `kr-1`]");
    expect(payload).toContain("- Owner: Alex");
    expect(payload).toContain("```json");
    expect(payload).toContain('"operations"');
  });

  test("returns empty when no objectives are active", async () => {
    const writeText = vi.fn();
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    const result = await copyActiveOkrsForAi(
      [{ ...ACTIVE_OBJECTIVE, startDate: "2025-01-01", endDate: "2025-03-31" }],
      { now: "2026-12-04", locale: "en-US", t },
    );

    expect(result).toBe("empty");
    expect(writeText).not.toHaveBeenCalled();
  });

  test("returns failed when clipboard is unavailable or rejects", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
    });
    expect(
      await copyActiveOkrsForAi([ACTIVE_OBJECTIVE], {
        now: "2026-12-04",
        locale: "en-US",
        t,
      }),
    ).toBe("failed");

    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
      configurable: true,
    });
    expect(
      await copyActiveOkrsForAi([ACTIVE_OBJECTIVE], {
        now: "2026-12-04",
        locale: "en-US",
        t,
      }),
    ).toBe("failed");
  });
});
