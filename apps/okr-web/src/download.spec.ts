import { afterEach, describe, expect, jest, mock, spyOn, test } from "bun:test";
import { downloadBlob } from "./download";

afterEach(() => {
  jest.useRealTimers();
  unstubAllGlobals();
  jest.restoreAllMocks();
});

describe("downloadBlob", () => {
  test("clicks a temporary download link and releases the URL", () => {
    jest.useFakeTimers();
    const createObjectURL = mock(() => "blob:okr-backup");
    const revokeObjectURL = mock(() => undefined);
    stubGlobal("URL", { ...URL, createObjectURL, revokeObjectURL } as unknown as typeof URL);
    const click = spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    downloadBlob("okr-backup.zip", new Blob(["x"], { type: "application/zip" }));

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(click).toHaveBeenCalledTimes(1);
    expect(document.querySelector("a[download]")).toBeNull();
    expect(revokeObjectURL).not.toHaveBeenCalled();

    jest.advanceTimersByTime(1000);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:okr-backup");
    click.mockRestore();
  });
});
