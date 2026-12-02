import { afterEach, describe, expect, test, vi } from "vitest";
import { downloadBlob } from "./download";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("downloadBlob", () => {
  test("clicks a temporary download link and releases the URL", () => {
    vi.useFakeTimers();
    const createObjectURL = vi.fn(() => "blob:okr-backup");
    const revokeObjectURL = vi.fn(() => undefined);
    vi.stubGlobal("URL", { ...URL, createObjectURL, revokeObjectURL } as unknown as typeof URL);
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    downloadBlob("okr-backup.zip", new Blob(["x"], { type: "application/zip" }));

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(click).toHaveBeenCalledTimes(1);
    expect(document.querySelector("a[download]")).toBeNull();
    expect(revokeObjectURL).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1000);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:okr-backup");
    click.mockRestore();
  });
});
