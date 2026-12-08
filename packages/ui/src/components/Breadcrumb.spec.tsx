import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { expectComponentSnapshot } from "../test-utils/snapshot";
import { Breadcrumb } from "./Breadcrumb";

afterEach(cleanup);

describe("Breadcrumb", () => {
  test("returns null when items is empty", () => {
    const { container } = render(<Breadcrumb items={[]} />);
    expect(container.firstChild).toBeNull();
  });

  test("renders links, buttons, static ancestors, and current page semantics", () => {
    const onHome = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    const onSection = vi.fn();

    render(
      <Breadcrumb
        label="Page path"
        items={[
          { id: "home", label: "Gallery", href: "/", onClick: onHome },
          { id: "roadmap", label: "Roadmap", onClick: onSection },
          { id: "group", label: "Navigation" },
          { id: "current", label: "Breadcrumb" },
        ]}
      />,
    );

    const nav = screen.getByRole("navigation", { name: "Page path" });
    expect(nav).toHaveAttribute("data-ui", "breadcrumb");

    const homeLink = screen.getByRole("link", { name: "Gallery" });
    expect(homeLink).toHaveAttribute("href", "/");
    fireEvent.click(homeLink);
    expect(onHome).toHaveBeenCalledTimes(1);

    const sectionBtn = screen.getByRole("button", { name: "Roadmap" });
    fireEvent.click(sectionBtn);
    expect(onSection).toHaveBeenCalledTimes(1);

    expect(screen.getByText("Navigation")).not.toHaveAttribute("aria-current");
    expect(screen.getByText("Breadcrumb")).toHaveAttribute("aria-current", "page");
  });

  test("matches its structural snapshot", () => {
    expectComponentSnapshot(
      <Breadcrumb
        items={[
          { label: "Gallery", href: "/" },
          { label: "Roadmap", href: "/roadmap" },
          { label: "UIFoundation" },
        ]}
      />,
    );
  });
});
