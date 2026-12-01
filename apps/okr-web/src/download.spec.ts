import { afterEach, describe, expect, rs, test } from "@rstest/core";
import { downloadBlob } from "./download";

afterEach(() => {
  rs.useRealTimers();
  rs.unstubAllGlobals();
  rs.restoreAllMocks?.();
});

describe("downloadBlob", () => {
  test("clicks a temporary download link and releases the URL", () => {
    rs.useFakeTimers();
    const createObjectURL = rs.fn(() => "blob:okr-backup");
    const revokeObjectURL = rs.fn();
    rs.stubGlobal("URL", { ...URL, createObjectURL, revokeObjectURL } as unknown as typeof URL);
    const click = rs.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    downloadBlob("okr-backup.zip", new Blob(["x"], { type: "application/zip" }));

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(click).toHaveBeenCalledTimes(1);
    expect(document.querySelector("a[download]")).toBeNull();
    expect(revokeObjectURL).not.toHaveBeenCalled();

    rs.advanceTimersByTime(1000);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:okr-backup");
    click.mockRestore();
  });
});
