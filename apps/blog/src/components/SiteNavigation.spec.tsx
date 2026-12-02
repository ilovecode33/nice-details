import { afterEach, describe, expect, test } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { UIFoundation } from "@ilovecode33/ui";
import { DICTIONARIES } from "../i18n";
import { SiteNavigation } from "./SiteNavigation";

afterEach(cleanup);

function LocationEcho() {
  const { pathname } = useLocation();
  return <span data-testid="path">{pathname}</span>;
}

describe("SiteNavigation", () => {
  test("highlights the active route and navigates across blog views", () => {
    render(
      <MemoryRouter initialEntries={["/posts/bun-today"]}>
        <UIFoundation dictionaries={DICTIONARIES}>
          <LocationEcho />
          <SiteNavigation />
        </UIFoundation>
      </MemoryRouter>,
    );

    expect(screen.getByRole("toolbar", { name: "Site navigation" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Posts" })).toHaveAttribute("aria-current", "page");

    fireEvent.click(screen.getByRole("link", { name: "About" }));
    expect(screen.getByTestId("path")).toHaveTextContent("/about");
  });
});
