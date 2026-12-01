import { describe, expect, test } from "@rstest/core";
import { render, screen, waitFor } from "@testing-library/react";
import { ReadonlyDocument } from "./ReadonlyDocument";

describe("ReadonlyDocument", () => {
  test("mounts the text in a readonly editor", async () => {
    render(<ReadonlyDocument text="<p>First line</p><p>Second line</p>" label="Policy" />);

    const document = await screen.findByLabelText("Policy");
    expect(document.getAttribute("aria-readonly")).toBe("true");
    await waitFor(() => expect(document.textContent).toContain("Second line"));
    expect(document.textContent).toContain("First line");
  });

  test("replaces the document when the text changes", async () => {
    const { rerender } = render(<ReadonlyDocument text="<p>Old content</p>" label="Policy" />);
    await waitFor(() =>
      expect(screen.getByLabelText("Policy").textContent).toContain("Old content"),
    );

    rerender(<ReadonlyDocument text="<p>New content</p>" label="Policy" />);
    await waitFor(() =>
      expect(screen.getByLabelText("Policy").textContent).toContain("New content"),
    );
  });
});
