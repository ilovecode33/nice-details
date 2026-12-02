import { afterEach, describe, expect, test } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { PageHeader } from "./PageHeader";

afterEach(cleanup);

describe("PageHeader", () => {
  test("renders badge, heading, and subtitle", () => {
    render(<PageHeader badge="Notes" title="Engineering" subtitle="Practical details." />);
    expect(screen.getByText("Notes")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Engineering" })).toBeInTheDocument();
    expect(screen.getByText("Practical details.")).toBeInTheDocument();
  });
});
